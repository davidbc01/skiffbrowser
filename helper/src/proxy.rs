//! A reverse proxy for a local dev server.
//!
//! It listens on a port of this computer, forwards every request to the target server and
//! reports each request and each response as an `Event`. It only talks plain HTTP/1.1 and it only
//! accepts targets on this same computer, so it cannot be used to reach anything else.
//!
//! Every connection carries one request: the proxy asks the target to close the connection after
//! the answer (`Connection: close`) and it asks for no compression, so bodies can be read in the log.

use serde::Serialize;
use std::io::{self, Read, Write};
use std::net::{Ipv4Addr, Shutdown, TcpListener, TcpStream, ToSocketAddrs};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::Arc;
use std::thread;
use std::time::{Duration, Instant};

/// Biggest request head (request line and headers) that is accepted.
const MAX_HEAD: usize = 64 * 1024;
/// Biggest request body that is accepted.
const MAX_REQUEST_BODY: usize = 8 * 1024 * 1024;
/// How much of a response is kept in memory to be logged. The client always gets all of it.
const MAX_CAPTURE: usize = 2 * 1024 * 1024;
/// How much of a body goes into an event. The browser accepts messages of up to 1 MiB.
const LOG_BODY: usize = 100 * 1024;
const CONNECT_TIMEOUT: Duration = Duration::from_secs(3);
const CLIENT_TIMEOUT: Duration = Duration::from_secs(30);
const TARGET_TIMEOUT: Duration = Duration::from_secs(120);

pub type Headers = Vec<(String, String)>;

/// What the proxy reports to the extension.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Event {
    Request {
        id: u64,
        method: String,
        path: String,
        headers: Headers,
        body: String,
        body_size: usize,
        binary: bool,
        truncated: bool,
    },
    Response {
        id: u64,
        status: u16,
        headers: Headers,
        body: String,
        body_size: usize,
        binary: bool,
        truncated: bool,
        ms: u64,
    },
    Failed {
        id: u64,
        message: String,
        ms: u64,
    },
}

pub type Emit = Arc<dyn Fn(Event) + Send + Sync>;

/* ---------- Target ---------- */

#[derive(Debug, Clone, PartialEq)]
pub struct Target {
    pub host: String,
    pub port: u16,
}

impl Target {
    /// How the target is written in the `Host` header and in messages.
    pub fn display(&self) -> String {
        if self.host.contains(':') {
            format!("[{}]:{}", self.host, self.port)
        } else {
            format!("{}:{}", self.host, self.port)
        }
    }
}

/// Reads what the user typed (`localhost:3000`, `http://127.0.0.1:5173`...).
/// Only plain http and only addresses of this same computer are accepted.
pub fn parse_target(text: &str) -> Result<Target, String> {
    let text = text.trim();
    let lower = text.to_ascii_lowercase();
    let rest = if let Some(rest) = lower.strip_prefix("http://") {
        rest
    } else if lower.contains("://") {
        return Err("only http addresses are supported".into());
    } else {
        lower.as_str()
    };
    let rest = rest.strip_suffix('/').unwrap_or(rest);
    if rest.is_empty() {
        return Err("write the address of your server, like localhost:3000".into());
    }
    if rest.contains('/') || rest.contains('?') || rest.contains('#') || rest.contains('@') {
        return Err("write only the host and the port, like localhost:3000".into());
    }

    let (host, port) = if let Some(inner) = rest.strip_prefix('[') {
        let (host, after) = inner.split_once(']').ok_or("the address is not valid")?;
        (host, after.strip_prefix(':'))
    } else {
        match rest.rsplit_once(':') {
            Some((host, port)) => (host, Some(port)),
            None => (rest, None),
        }
    };

    let port = match port {
        None => 80,
        Some(text) => text
            .parse::<u16>()
            .ok()
            .filter(|port| *port != 0)
            .ok_or("the port is not valid")?,
    };

    let is_local = host == "localhost"
        || host == "::1"
        || host.parse::<Ipv4Addr>().is_ok_and(|ip| ip.is_loopback());
    if !is_local {
        return Err(
            "only addresses of this computer are allowed (localhost, 127.0.0.1 or [::1])".into(),
        );
    }

    Ok(Target {
        host: host.to_string(),
        port,
    })
}

/* ---------- Reading HTTP ---------- */

struct Head {
    first: String,
    headers: Headers,
}

fn find_head_end(buf: &[u8]) -> Option<usize> {
    buf.windows(4).position(|w| w == b"\r\n\r\n").map(|i| i + 4)
}

fn parse_head(bytes: &[u8]) -> Option<Head> {
    let text = String::from_utf8_lossy(bytes);
    let mut lines = text.split("\r\n");
    let first = lines.next()?.to_string();
    if first.is_empty() {
        return None;
    }
    let mut headers = Vec::new();
    for line in lines {
        if line.is_empty() {
            break;
        }
        let (name, value) = line.split_once(':')?;
        headers.push((name.trim().to_string(), value.trim().to_string()));
    }
    Some(Head { first, headers })
}

fn header<'a>(headers: &'a Headers, name: &str) -> Option<&'a str> {
    headers
        .iter()
        .find(|(key, _)| key.eq_ignore_ascii_case(name))
        .map(|(_, value)| value.as_str())
}

fn is_chunked(headers: &Headers) -> bool {
    header(headers, "transfer-encoding").is_some_and(|v| v.to_ascii_lowercase().contains("chunked"))
}

fn parse_request_line(line: &str) -> Option<(String, String)> {
    let mut parts = line.split_whitespace();
    let method = parts.next()?;
    let path = parts.next()?;
    let version = parts.next()?;
    if parts.next().is_some() || !version.starts_with("HTTP/") {
        return None;
    }
    Some((method.to_string(), path.to_string()))
}

fn parse_status(line: &str) -> Option<u16> {
    let mut parts = line.split_whitespace();
    if !parts.next()?.starts_with("HTTP/") {
        return None;
    }
    parts.next()?.parse().ok()
}

/// Reads until the end of the head. Gives the head and whatever came after it.
/// `None` means the other side closed the connection without sending anything.
fn read_head(stream: &mut TcpStream) -> io::Result<Option<(Vec<u8>, Vec<u8>)>> {
    let mut buf = Vec::new();
    let mut chunk = [0u8; 4096];
    loop {
        if let Some(end) = find_head_end(&buf) {
            let rest = buf.split_off(end);
            return Ok(Some((buf, rest)));
        }
        if buf.len() > MAX_HEAD {
            return Err(io::Error::new(
                io::ErrorKind::InvalidData,
                "the head is too big",
            ));
        }
        let n = stream.read(&mut chunk)?;
        if n == 0 {
            return if buf.is_empty() {
                Ok(None)
            } else {
                Err(io::ErrorKind::UnexpectedEof.into())
            };
        }
        buf.extend_from_slice(&chunk[..n]);
    }
}

/// Decodes as many chunks of a `Transfer-Encoding: chunked` body as `data` holds.
/// Gives the bytes and whether the last chunk has arrived. `None` if it is not valid.
fn decode_chunked(data: &[u8]) -> Option<(Vec<u8>, bool)> {
    let mut out = Vec::new();
    let mut pos = 0;
    loop {
        let rest = &data[pos..];
        let Some(line_end) = rest.windows(2).position(|w| w == b"\r\n") else {
            return Some((out, false));
        };
        let line = std::str::from_utf8(&rest[..line_end]).ok()?;
        let size = usize::from_str_radix(line.split(';').next()?.trim(), 16).ok()?;
        pos += line_end + 2;

        if size == 0 {
            let tail = &data[pos..];
            let done = tail.starts_with(b"\r\n") || tail.windows(4).any(|w| w == b"\r\n\r\n");
            return Some((out, done));
        }
        if data.len() - pos < size {
            out.extend_from_slice(&data[pos..]);
            return Some((out, false));
        }
        out.extend_from_slice(&data[pos..pos + size]);
        pos += size;
        if data.len() < pos + 2 {
            return Some((out, false));
        }
        if &data[pos..pos + 2] != b"\r\n" {
            return None;
        }
        pos += 2;
    }
}

/// Reads the body of a request. `buf` holds what already arrived after the head.
fn read_request_body(
    stream: &mut TcpStream,
    headers: &Headers,
    mut buf: Vec<u8>,
) -> io::Result<Vec<u8>> {
    let bad = |message: &str| io::Error::new(io::ErrorKind::InvalidData, message.to_string());
    let mut chunk = [0u8; 16 * 1024];

    // A client that waits for permission to send the body gets it
    let expects = header(headers, "expect").is_some_and(|v| v.eq_ignore_ascii_case("100-continue"));
    let mut told = false;
    let mut tell = |stream: &mut TcpStream| -> io::Result<()> {
        if expects && !told {
            told = true;
            stream.write_all(b"HTTP/1.1 100 Continue\r\n\r\n")?;
        }
        Ok(())
    };

    if is_chunked(headers) {
        loop {
            match decode_chunked(&buf) {
                None => return Err(bad("the body is not valid")),
                Some((body, true)) => return Ok(body),
                Some(_) => {}
            }
            if buf.len() > MAX_REQUEST_BODY {
                return Err(bad("the body is too big"));
            }
            tell(stream)?;
            let n = stream.read(&mut chunk)?;
            if n == 0 {
                return Err(io::ErrorKind::UnexpectedEof.into());
            }
            buf.extend_from_slice(&chunk[..n]);
        }
    }

    let Some(length) = header(headers, "content-length") else {
        return Ok(Vec::new());
    };
    let length: usize = length
        .trim()
        .parse()
        .map_err(|_| bad("the length is not valid"))?;
    if length > MAX_REQUEST_BODY {
        return Err(bad("the body is too big"));
    }
    while buf.len() < length {
        tell(stream)?;
        let n = stream.read(&mut chunk)?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        buf.extend_from_slice(&chunk[..n]);
    }
    buf.truncate(length);
    Ok(buf)
}

/* ---------- What goes into the log ---------- */

/// The text of a body for the log: (text, binary, truncated). Binary bodies are not shown.
fn describe_body(bytes: &[u8]) -> (String, bool, bool) {
    let truncated = bytes.len() > LOG_BODY;
    let shown = &bytes[..bytes.len().min(LOG_BODY)];
    if shown.contains(&0) {
        return (String::new(), true, truncated);
    }
    match std::str::from_utf8(shown) {
        Ok(text) => (text.to_string(), false, truncated),
        // The cut can land in the middle of a character, and that is not binary
        Err(error) if truncated && error.error_len().is_none() => {
            let text = std::str::from_utf8(&shown[..error.valid_up_to()]).unwrap_or_default();
            (text.to_string(), false, true)
        }
        Err(_) => (String::new(), true, truncated),
    }
}

/* ---------- The proxy ---------- */

struct Shared {
    target: Target,
    emit: Emit,
    next_id: AtomicU64,
}

pub struct Proxy {
    stop: Arc<AtomicBool>,
    port: u16,
}

impl Proxy {
    /// Starts listening on `listen` (0 picks a free port) in this computer only.
    pub fn start(listen: u16, target: Target, emit: Emit) -> io::Result<Proxy> {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, listen))?;
        listener.set_nonblocking(true)?;
        let port = listener.local_addr()?.port();

        let stop = Arc::new(AtomicBool::new(false));
        let shared = Arc::new(Shared {
            target,
            emit,
            next_id: AtomicU64::new(0),
        });

        let flag = stop.clone();
        thread::spawn(move || {
            while !flag.load(Ordering::Relaxed) {
                match listener.accept() {
                    Ok((stream, _)) => {
                        let shared = shared.clone();
                        thread::spawn(move || handle_connection(stream, &shared));
                    }
                    Err(_) => thread::sleep(Duration::from_millis(20)),
                }
            }
        });

        Ok(Proxy { stop, port })
    }

    pub fn port(&self) -> u16 {
        self.port
    }
}

impl Drop for Proxy {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
    }
}

fn write_error(client: &mut TcpStream, status: u16, reason: &str, message: &str) {
    let body = format!("{message}\n");
    let answer = format!(
        "HTTP/1.1 {status} {reason}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = client.write_all(answer.as_bytes());
}

fn connect(target: &Target) -> io::Result<TcpStream> {
    let mut last = io::Error::new(io::ErrorKind::NotFound, "the address has no results");
    for address in (target.host.as_str(), target.port).to_socket_addrs()? {
        match TcpStream::connect_timeout(&address, CONNECT_TIMEOUT) {
            Ok(stream) => return Ok(stream),
            Err(error) => last = error,
        }
    }
    Err(last)
}

/// One connection, one request.
fn handle_connection(mut client: TcpStream, shared: &Shared) {
    let started = Instant::now();
    let _ = client.set_nonblocking(false);
    let _ = client.set_read_timeout(Some(CLIENT_TIMEOUT));
    let _ = client.set_write_timeout(Some(CLIENT_TIMEOUT));

    // Browsers open connections they never use
    let Ok(Some((head_bytes, rest))) = read_head(&mut client) else {
        return;
    };
    let Some(head) = parse_head(&head_bytes) else {
        return write_error(
            &mut client,
            400,
            "Bad Request",
            "Skiff could not read this request",
        );
    };
    let Some((method, path)) = parse_request_line(&head.first) else {
        return write_error(
            &mut client,
            400,
            "Bad Request",
            "Skiff could not read this request",
        );
    };

    let id = shared.next_id.fetch_add(1, Ordering::Relaxed) + 1;
    let ms = || started.elapsed().as_millis() as u64;
    let fail = |client: &mut TcpStream, status: u16, reason: &str, message: String| {
        (shared.emit)(Event::Failed {
            id,
            message: message.clone(),
            ms: ms(),
        });
        write_error(client, status, reason, &format!("Skiff: {message}"));
    };

    let upgrade = header(&head.headers, "upgrade").is_some();
    let body = if upgrade {
        Vec::new()
    } else {
        match read_request_body(&mut client, &head.headers, rest.clone()) {
            Ok(body) => body,
            Err(error) => {
                let (status, reason) = if error.to_string().contains("too big") {
                    (413, "Payload Too Large")
                } else {
                    (400, "Bad Request")
                };
                return write_error(&mut client, status, reason, &format!("Skiff: {error}"));
            }
        }
    };

    let (text, binary, truncated) = describe_body(&body);
    (shared.emit)(Event::Request {
        id,
        method: method.clone(),
        path: path.clone(),
        headers: head.headers.clone(),
        body: text,
        body_size: body.len(),
        binary,
        truncated,
    });

    let mut upstream = match connect(&shared.target) {
        Ok(stream) => stream,
        Err(error) => {
            let message = format!("could not reach {}: {error}", shared.target.display());
            return fail(&mut client, 502, "Bad Gateway", message);
        }
    };
    let _ = upstream.set_read_timeout(Some(TARGET_TIMEOUT));
    let _ = upstream.set_write_timeout(Some(CLIENT_TIMEOUT));

    // The head that goes to the target
    let mut out = format!("{method} {path} HTTP/1.1\r\n").into_bytes();
    let host = shared.target.display();
    if upgrade {
        // A WebSocket needs its own headers as they came. Only the host changes.
        for (name, value) in &head.headers {
            if !name.eq_ignore_ascii_case("host") {
                out.extend_from_slice(format!("{name}: {value}\r\n").as_bytes());
            }
        }
        out.extend_from_slice(format!("Host: {host}\r\n\r\n").as_bytes());
        out.extend_from_slice(&rest);
    } else {
        const DROPPED: [&str; 10] = [
            "host",
            "connection",
            "proxy-connection",
            "keep-alive",
            "accept-encoding",
            "transfer-encoding",
            "content-length",
            "expect",
            "te",
            "trailer",
        ];
        for (name, value) in &head.headers {
            if !DROPPED
                .iter()
                .any(|dropped| name.eq_ignore_ascii_case(dropped))
            {
                out.extend_from_slice(format!("{name}: {value}\r\n").as_bytes());
            }
        }
        out.extend_from_slice(
            format!("Host: {host}\r\nAccept-Encoding: identity\r\nConnection: close\r\n")
                .as_bytes(),
        );
        if !body.is_empty() || matches!(method.as_str(), "POST" | "PUT" | "PATCH") {
            out.extend_from_slice(format!("Content-Length: {}\r\n", body.len()).as_bytes());
        }
        out.extend_from_slice(b"\r\n");
        out.extend_from_slice(&body);
    }
    if upstream.write_all(&out).is_err() {
        let message = format!("could not send the request to {host}");
        return fail(&mut client, 502, "Bad Gateway", message);
    }

    if upgrade {
        return tunnel(client, upstream, shared, id, started);
    }

    // The answer goes to the client as it arrives, and a copy is kept for the log
    let mut captured: Vec<u8> = Vec::new();
    let mut total = 0usize;
    let mut info: Option<ResponseInfo> = None;
    let mut chunk = [0u8; 16 * 1024];
    let head_request = method.eq_ignore_ascii_case("HEAD");

    loop {
        let n = match upstream.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => n,
            Err(error) => {
                if total == 0 {
                    let timed_out = matches!(
                        error.kind(),
                        io::ErrorKind::TimedOut | io::ErrorKind::WouldBlock
                    );
                    let (status, reason, what) = if timed_out {
                        (504, "Gateway Timeout", "no answer".to_string())
                    } else {
                        (502, "Bad Gateway", error.to_string())
                    };
                    return fail(&mut client, status, reason, format!("{host}: {what}"));
                }
                break;
            }
        };
        if client.write_all(&chunk[..n]).is_err() {
            return; // the client went away
        }
        total += n;
        if captured.len() < MAX_CAPTURE {
            let take = (MAX_CAPTURE - captured.len()).min(n);
            captured.extend_from_slice(&chunk[..take]);
        }

        if info.is_none() {
            info = ResponseInfo::from(&captured, head_request);
        }
        if info
            .as_ref()
            .is_some_and(|info| info.is_complete(&captured, total))
        {
            break;
        }
    }

    if total == 0 {
        let message = format!("{host} closed the connection without answering");
        return fail(&mut client, 502, "Bad Gateway", message);
    }
    let Some(info) = info else {
        return (shared.emit)(Event::Failed {
            id,
            message: format!("{host} did not answer with HTTP"),
            ms: ms(),
        });
    };

    let raw = &captured[info.head_len.min(captured.len())..];
    let chunked = is_chunked(&info.headers);
    let decoded = if chunked {
        decode_chunked(raw).map_or_else(|| raw.to_vec(), |(bytes, _)| bytes)
    } else {
        raw.to_vec()
    };
    let cut = total > captured.len();
    let encoded = header(&info.headers, "content-encoding")
        .is_some_and(|value| !value.eq_ignore_ascii_case("identity"));
    let (text, binary, truncated) = if encoded {
        (String::new(), true, false)
    } else {
        describe_body(&decoded)
    };
    let body_size = if cut && !chunked {
        total - info.head_len
    } else {
        decoded.len()
    };

    (shared.emit)(Event::Response {
        id,
        status: info.status,
        headers: info.headers.clone(),
        body: text,
        body_size,
        binary,
        truncated: truncated || cut,
        ms: ms(),
    });
}

/* ---------- The answer of the target ---------- */

enum Framing {
    Length(usize),
    Chunked,
    Close,
}

struct ResponseInfo {
    head_len: usize,
    status: u16,
    headers: Headers,
    framing: Framing,
}

impl ResponseInfo {
    /// Reads the head of the answer once it has arrived.
    fn from(captured: &[u8], head_request: bool) -> Option<ResponseInfo> {
        let head_len = find_head_end(captured)?;
        let head = parse_head(&captured[..head_len])?;
        let status = parse_status(&head.first)?;

        let framing = if head_request || status / 100 == 1 || status == 204 || status == 304 {
            Framing::Length(0)
        } else if is_chunked(&head.headers) {
            Framing::Chunked
        } else if let Some(length) =
            header(&head.headers, "content-length").and_then(|v| v.parse().ok())
        {
            Framing::Length(length)
        } else {
            Framing::Close
        };

        Some(ResponseInfo {
            head_len,
            status,
            headers: head.headers,
            framing,
        })
    }

    /// Tells if the whole answer has arrived, so the proxy need not wait for the target to hang up.
    fn is_complete(&self, captured: &[u8], total: usize) -> bool {
        match self.framing {
            Framing::Length(length) => total - self.head_len >= length,
            Framing::Chunked => {
                total == captured.len()
                    && captured.ends_with(b"0\r\n\r\n")
                    && decode_chunked(&captured[self.head_len..]).is_some_and(|(_, done)| done)
            }
            Framing::Close => false,
        }
    }
}

/* ---------- WebSockets and other upgrades ---------- */

/// After the answer to an upgrade request, the two sides talk freely and the proxy only passes bytes on.
fn tunnel(
    mut client: TcpStream,
    mut upstream: TcpStream,
    shared: &Shared,
    id: u64,
    started: Instant,
) {
    let host = shared.target.display();
    let ms = || started.elapsed().as_millis() as u64;

    let (head_bytes, rest) = match read_head(&mut upstream) {
        Ok(Some(parts)) => parts,
        _ => {
            (shared.emit)(Event::Failed {
                id,
                message: format!("{host} did not answer"),
                ms: ms(),
            });
            return write_error(
                &mut client,
                502,
                "Bad Gateway",
                "Skiff: the server did not answer",
            );
        }
    };
    if client.write_all(&head_bytes).is_err() || client.write_all(&rest).is_err() {
        return;
    }

    if let Some(head) = parse_head(&head_bytes) {
        (shared.emit)(Event::Response {
            id,
            status: parse_status(&head.first).unwrap_or(0),
            headers: head.headers,
            body: String::new(),
            body_size: 0,
            binary: false,
            truncated: false,
            ms: ms(),
        });
    }

    // From here on nobody waits for a limit of time
    let _ = client.set_read_timeout(None);
    let _ = upstream.set_read_timeout(None);
    let (Ok(mut client_read), Ok(mut upstream_write)) = (client.try_clone(), upstream.try_clone())
    else {
        return;
    };
    let forward = thread::spawn(move || {
        let _ = io::copy(&mut client_read, &mut upstream_write);
        let _ = upstream_write.shutdown(Shutdown::Write);
    });
    let _ = io::copy(&mut upstream, &mut client);
    let _ = client.shutdown(Shutdown::Write);
    let _ = forward.join();
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc;
    use std::sync::Mutex;

    /* ----- Pieces ----- */

    #[test]
    fn targets_on_this_computer_are_accepted() {
        let ok = |text: &str| parse_target(text).unwrap();
        assert_eq!(
            ok("localhost:3000"),
            Target {
                host: "localhost".into(),
                port: 3000
            }
        );
        assert_eq!(
            ok(" http://127.0.0.1:5173/ "),
            Target {
                host: "127.0.0.1".into(),
                port: 5173
            }
        );
        assert_eq!(ok("HTTP://LocalHost:8000").host, "localhost");
        assert_eq!(ok("localhost").port, 80);
        assert_eq!(
            ok("[::1]:4321"),
            Target {
                host: "::1".into(),
                port: 4321
            }
        );
        assert_eq!(ok("127.0.0.1:1").port, 1);
    }

    #[test]
    fn other_targets_are_refused() {
        for text in [
            "",
            "example.com:80",
            "192.168.1.5:3000",
            "0.0.0.0:3000",
            "https://localhost:3000",
            "ftp://localhost",
            "localhost:3000/api",
            "localhost:0",
            "localhost:99999",
            "localhost:abc",
            "user@localhost:3000",
            "[::1",
        ] {
            assert!(parse_target(text).is_err(), "{text:?} should be refused");
        }
    }

    #[test]
    fn target_is_written_for_the_host_header() {
        assert_eq!(
            parse_target("localhost:3000").unwrap().display(),
            "localhost:3000"
        );
        assert_eq!(parse_target("[::1]:3000").unwrap().display(), "[::1]:3000");
    }

    #[test]
    fn chunked_bodies_are_decoded() {
        let (body, done) = decode_chunked(b"5\r\nhello\r\n6\r\n world\r\n0\r\n\r\n").unwrap();
        assert_eq!(body, b"hello world");
        assert!(done);

        // Not finished yet: what is there is returned
        let (body, done) = decode_chunked(b"5\r\nhello\r\n6\r\n wo").unwrap();
        assert_eq!(body, b"hello wo");
        assert!(!done);
        let (body, done) = decode_chunked(b"5\r\nhello\r\n0\r\n").unwrap();
        assert_eq!(body, b"hello");
        assert!(!done);

        // Extensions after the size are ignored, and so is the case of the digits
        let (body, done) = decode_chunked(b"A;x=1\r\n0123456789\r\n0\r\n\r\n").unwrap();
        assert_eq!(body, b"0123456789");
        assert!(done);

        assert!(decode_chunked(b"zz\r\nhello\r\n").is_none());
        assert!(decode_chunked(b"5\r\nhelloXX0\r\n\r\n").is_none());
    }

    #[test]
    fn bodies_are_described_for_the_log() {
        assert_eq!(describe_body(b"hola"), ("hola".to_string(), false, false));
        assert_eq!(describe_body(b""), (String::new(), false, false));
        assert_eq!(
            describe_body(&[0xff, 0x00, 0x01]),
            (String::new(), true, false)
        );
        assert_eq!(
            describe_body(&[b'a', 0xff, b'b']),
            (String::new(), true, false)
        );

        let long = "a".repeat(LOG_BODY + 10);
        let (text, binary, truncated) = describe_body(long.as_bytes());
        assert_eq!(text.len(), LOG_BODY);
        assert!(!binary && truncated);

        // A cut in the middle of a character is not binary
        let mut tricky = "a".repeat(LOG_BODY - 1);
        tricky.push('é');
        tricky.push_str("zzz");
        let (text, binary, truncated) = describe_body(tricky.as_bytes());
        assert_eq!(text.len(), LOG_BODY - 1);
        assert!(!binary && truncated);
    }

    #[test]
    fn heads_are_parsed() {
        let head = parse_head(b"GET /a?b=1 HTTP/1.1\r\nHost: x\r\nX-Two:  2 \r\n\r\n").unwrap();
        assert_eq!(
            parse_request_line(&head.first),
            Some(("GET".into(), "/a?b=1".into()))
        );
        assert_eq!(header(&head.headers, "host"), Some("x"));
        assert_eq!(header(&head.headers, "X-TWO"), Some("2"));
        assert!(parse_head(b"GET / HTTP/1.1\r\nbroken header\r\n\r\n").is_none());
        assert_eq!(parse_request_line("GET /"), None);
        assert_eq!(parse_request_line("GET / FTP/1"), None);
        assert_eq!(parse_status("HTTP/1.1 404 Not Found"), Some(404));
        assert_eq!(parse_status("hello 404"), None);
    }

    /* ----- The whole proxy, against a fake server ----- */

    type Log = Arc<Mutex<Vec<Event>>>;

    fn collector() -> (Emit, Log) {
        let log: Log = Arc::new(Mutex::new(Vec::new()));
        let sink = log.clone();
        let emit: Emit = Arc::new(move |event| sink.lock().unwrap().push(event));
        (emit, log)
    }

    fn wait_for(log: &Log, count: usize) -> Vec<Event> {
        for _ in 0..300 {
            if log.lock().unwrap().len() >= count {
                break;
            }
            thread::sleep(Duration::from_millis(10));
        }
        log.lock().unwrap().clone()
    }

    /// A server that answers one request with `answer` and tells what it received.
    fn upstream(answer: Vec<u8>) -> (u16, mpsc::Receiver<Vec<u8>>) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let (sender, receiver) = mpsc::channel();
        thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut got = Vec::new();
            let mut chunk = [0u8; 4096];
            let (head_end, length) = loop {
                let n = stream.read(&mut chunk).unwrap();
                got.extend_from_slice(&chunk[..n]);
                if let Some(end) = find_head_end(&got) {
                    let head = parse_head(&got[..end]).unwrap();
                    let length =
                        header(&head.headers, "content-length").map_or(0, |v| v.parse().unwrap());
                    break (end, length);
                }
                assert!(n > 0, "the proxy closed the connection");
            };
            while got.len() < head_end + length {
                let n = stream.read(&mut chunk).unwrap();
                got.extend_from_slice(&chunk[..n]);
            }
            sender.send(got).unwrap();
            stream.write_all(&answer).unwrap();
        });
        (port, receiver)
    }

    fn start(port: u16) -> (Proxy, Log) {
        let (emit, log) = collector();
        let target = Target {
            host: "127.0.0.1".into(),
            port,
        };
        (Proxy::start(0, target, emit).unwrap(), log)
    }

    /// Sends the bytes to the proxy and returns everything it answers.
    fn ask(proxy: &Proxy, request: &[u8]) -> Vec<u8> {
        let mut stream = TcpStream::connect(("127.0.0.1", proxy.port())).unwrap();
        stream
            .set_read_timeout(Some(Duration::from_secs(5)))
            .unwrap();
        stream.write_all(request).unwrap();
        let mut answer = Vec::new();
        stream.read_to_end(&mut answer).unwrap();
        answer
    }

    fn text(bytes: &[u8]) -> String {
        String::from_utf8_lossy(bytes).into_owned()
    }

    #[test]
    fn a_get_goes_through_and_is_logged() {
        let answer = b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 5\r\nConnection: close\r\n\r\nhello";
        let (port, seen) = upstream(answer.to_vec());
        let (proxy, log) = start(port);

        let got = ask(&proxy, b"GET /a?x=1 HTTP/1.1\r\nHost: localhost:8080\r\nAccept-Encoding: gzip\r\nX-Mine: yes\r\n\r\n");
        assert_eq!(got, answer);

        let received = text(&seen.recv().unwrap());
        assert!(received.starts_with("GET /a?x=1 HTTP/1.1\r\n"));
        assert!(received.contains(&format!("Host: 127.0.0.1:{port}\r\n")));
        assert!(received.contains("Accept-Encoding: identity\r\n"));
        assert!(received.contains("Connection: close\r\n"));
        assert!(received.contains("X-Mine: yes\r\n"));
        assert!(!received.contains("gzip"));
        assert!(!received.contains("Content-Length"));

        let events = wait_for(&log, 2);
        assert_eq!(events.len(), 2);
        match &events[0] {
            Event::Request {
                id,
                method,
                path,
                body,
                body_size,
                ..
            } => {
                assert_eq!((*id, method.as_str(), path.as_str()), (1, "GET", "/a?x=1"));
                assert_eq!((body.as_str(), *body_size), ("", 0));
            }
            other => panic!("unexpected {other:?}"),
        }
        match &events[1] {
            Event::Response {
                id,
                status,
                body,
                body_size,
                binary,
                truncated,
                headers,
                ..
            } => {
                assert_eq!(
                    (*id, *status, body.as_str(), *body_size),
                    (1, 200, "hello", 5)
                );
                assert!(!binary && !truncated);
                assert_eq!(header(headers, "content-type"), Some("text/plain"));
            }
            other => panic!("unexpected {other:?}"),
        }
    }

    #[test]
    fn a_post_body_is_forwarded() {
        let (port, seen) = upstream(b"HTTP/1.1 201 Created\r\nContent-Length: 0\r\n\r\n".to_vec());
        let (proxy, log) = start(port);

        let got = ask(&proxy, b"POST /users HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: 7\r\n\r\n{\"a\":1}");
        assert!(text(&got).starts_with("HTTP/1.1 201 Created"));

        let received = seen.recv().unwrap();
        assert!(received.ends_with(b"\r\n\r\n{\"a\":1}"));
        assert!(text(&received).contains("Content-Length: 7\r\n"));

        let events = wait_for(&log, 2);
        match &events[0] {
            Event::Request {
                method,
                body,
                body_size,
                ..
            } => {
                assert_eq!(
                    (method.as_str(), body.as_str(), *body_size),
                    ("POST", "{\"a\":1}", 7)
                );
            }
            other => panic!("unexpected {other:?}"),
        }
        assert!(matches!(&events[1], Event::Response { status: 201, .. }));
    }

    #[test]
    fn a_chunked_request_is_sent_with_its_length() {
        let (port, seen) = upstream(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n".to_vec());
        let (proxy, log) = start(port);

        ask(&proxy, b"POST /x HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n3\r\nabc\r\n2\r\nde\r\n0\r\n\r\n");

        let received = seen.recv().unwrap();
        let sent = text(&received);
        assert!(sent.contains("Content-Length: 5\r\n"));
        assert!(!sent.to_lowercase().contains("transfer-encoding"));
        assert!(received.ends_with(b"\r\n\r\nabcde"));
        match &wait_for(&log, 1)[0] {
            Event::Request { body, .. } => assert_eq!(body, "abcde"),
            other => panic!("unexpected {other:?}"),
        }
    }

    #[test]
    fn an_empty_post_still_has_a_length() {
        let (port, seen) = upstream(b"HTTP/1.1 204 No Content\r\n\r\n".to_vec());
        let (proxy, _log) = start(port);
        ask(&proxy, b"POST /x HTTP/1.1\r\nHost: x\r\n\r\n");
        assert!(text(&seen.recv().unwrap()).contains("Content-Length: 0\r\n"));
    }

    #[test]
    fn a_chunked_answer_is_relayed_as_it_is_and_decoded_in_the_log() {
        let answer = b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\nContent-Type: text/plain\r\n\r\n5\r\nhello\r\n6\r\n world\r\n0\r\n\r\n";
        let (port, _seen) = upstream(answer.to_vec());
        let (proxy, log) = start(port);

        assert_eq!(ask(&proxy, b"GET / HTTP/1.1\r\nHost: x\r\n\r\n"), answer);
        match &wait_for(&log, 2)[1] {
            Event::Response {
                body, body_size, ..
            } => assert_eq!((body.as_str(), *body_size), ("hello world", 11)),
            other => panic!("unexpected {other:?}"),
        }
    }

    #[test]
    fn an_answer_without_length_ends_when_the_server_hangs_up() {
        let (port, _seen) =
            upstream(b"HTTP/1.1 200 OK\r\nConnection: close\r\n\r\nuntil the end".to_vec());
        let (proxy, log) = start(port);
        let got = ask(&proxy, b"GET / HTTP/1.1\r\nHost: x\r\n\r\n");
        assert!(text(&got).ends_with("until the end"));
        match &wait_for(&log, 2)[1] {
            Event::Response { body, .. } => assert_eq!(body, "until the end"),
            other => panic!("unexpected {other:?}"),
        }
    }

    #[test]
    fn a_server_that_is_down_gives_a_502_and_a_failure() {
        // A port where nobody listens
        let port = TcpListener::bind("127.0.0.1:0")
            .unwrap()
            .local_addr()
            .unwrap()
            .port();
        let (proxy, log) = start(port);

        let got = text(&ask(&proxy, b"GET / HTTP/1.1\r\nHost: x\r\n\r\n"));
        assert!(got.starts_with("HTTP/1.1 502 Bad Gateway"), "{got}");
        assert!(got.contains("could not reach"));

        let events = wait_for(&log, 2);
        assert!(matches!(&events[0], Event::Request { .. }));
        match &events[1] {
            Event::Failed { id, message, .. } => {
                assert_eq!(*id, 1);
                assert!(message.contains(&port.to_string()));
            }
            other => panic!("unexpected {other:?}"),
        }
    }

    #[test]
    fn binary_and_encoded_bodies_are_not_shown() {
        let mut answer = b"HTTP/1.1 200 OK\r\nContent-Length: 4\r\n\r\n".to_vec();
        answer.extend_from_slice(&[0x89, 0x50, 0x00, 0xff]);
        let (port, _seen) = upstream(answer.clone());
        let (proxy, log) = start(port);
        assert_eq!(ask(&proxy, b"GET / HTTP/1.1\r\nHost: x\r\n\r\n"), answer);
        match &wait_for(&log, 2)[1] {
            Event::Response {
                body,
                binary,
                body_size,
                ..
            } => {
                assert_eq!((body.as_str(), *binary, *body_size), ("", true, 4));
            }
            other => panic!("unexpected {other:?}"),
        }

        let (port, _seen) = upstream(
            b"HTTP/1.1 200 OK\r\nContent-Encoding: gzip\r\nContent-Length: 3\r\n\r\nabc".to_vec(),
        );
        let (proxy, log) = start(port);
        ask(&proxy, b"GET / HTTP/1.1\r\nHost: x\r\n\r\n");
        assert!(matches!(
            &wait_for(&log, 2)[1],
            Event::Response { binary: true, .. }
        ));
    }

    #[test]
    fn a_big_answer_reaches_the_client_whole_and_is_cut_in_the_log() {
        let size = 3 * 1024 * 1024;
        let mut answer = format!("HTTP/1.1 200 OK\r\nContent-Length: {size}\r\n\r\n").into_bytes();
        answer.extend(std::iter::repeat_n(b'a', size));
        let (port, _seen) = upstream(answer.clone());
        let (proxy, log) = start(port);

        let got = ask(&proxy, b"GET / HTTP/1.1\r\nHost: x\r\n\r\n");
        assert_eq!(got.len(), answer.len());

        match &wait_for(&log, 2)[1] {
            Event::Response {
                body,
                body_size,
                truncated,
                ..
            } => {
                assert_eq!(body.len(), LOG_BODY);
                assert_eq!(*body_size, size);
                assert!(*truncated);
            }
            other => panic!("unexpected {other:?}"),
        }
    }

    #[test]
    fn an_upgrade_becomes_a_tunnel() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let mut chunk = [0u8; 4096];
            let mut got = Vec::new();
            while find_head_end(&got).is_none() {
                let n = stream.read(&mut chunk).unwrap();
                got.extend_from_slice(&chunk[..n]);
            }
            stream
                .write_all(b"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n")
                .unwrap();
            // Echo, in capitals
            loop {
                let n = stream.read(&mut chunk).unwrap();
                if n == 0 {
                    break;
                }
                stream.write_all(&chunk[..n].to_ascii_uppercase()).unwrap();
            }
        });
        let (proxy, log) = start(port);

        let mut stream = TcpStream::connect(("127.0.0.1", proxy.port())).unwrap();
        stream
            .set_read_timeout(Some(Duration::from_secs(5)))
            .unwrap();
        stream
            .write_all(
                b"GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n",
            )
            .unwrap();
        let mut got = [0u8; 200];
        let mut have = 0;
        while find_head_end(&got[..have]).is_none() {
            have += stream.read(&mut got[have..]).unwrap();
        }
        assert!(text(&got[..have]).starts_with("HTTP/1.1 101"));

        stream.write_all(b"ping").unwrap();
        let mut echo = [0u8; 4];
        stream.read_exact(&mut echo).unwrap();
        assert_eq!(&echo, b"PING");

        let events = wait_for(&log, 2);
        assert!(matches!(&events[0], Event::Request { path, .. } if path == "/ws"));
        assert!(matches!(&events[1], Event::Response { status: 101, .. }));
    }

    #[test]
    fn bad_requests_get_a_400_and_nothing_else() {
        let (proxy, log) = start(1);
        let got = text(&ask(&proxy, b"hello there\r\n\r\n"));
        assert!(got.starts_with("HTTP/1.1 400"), "{got}");
        assert!(log.lock().unwrap().is_empty());

        // A connection that sends nothing is just closed
        drop(TcpStream::connect(("127.0.0.1", proxy.port())).unwrap());
    }

    #[test]
    fn ids_go_up_and_stopping_closes_the_port() {
        let answer = b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n";
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        thread::spawn(move || {
            for stream in listener.incoming().take(2) {
                let mut stream = stream.unwrap();
                let mut chunk = [0u8; 1024];
                let _ = stream.read(&mut chunk);
                stream.write_all(answer).unwrap();
            }
        });
        let (proxy, log) = start(port);
        ask(&proxy, b"GET /1 HTTP/1.1\r\nHost: x\r\n\r\n");
        ask(&proxy, b"GET /2 HTTP/1.1\r\nHost: x\r\n\r\n");
        let events = wait_for(&log, 4);
        let ids: Vec<u64> = events
            .iter()
            .filter_map(|e| match e {
                Event::Request { id, .. } => Some(*id),
                _ => None,
            })
            .collect();
        assert_eq!(ids, vec![1, 2]);

        let listening = proxy.port();
        drop(proxy);
        thread::sleep(Duration::from_millis(200));
        assert!(TcpStream::connect(("127.0.0.1", listening)).is_err());
    }
}
