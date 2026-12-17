//! Skiff helper: a small program that the Skiff extension talks to through native messaging.
//!
//! The browser starts this program and exchanges messages with it over stdin and stdout.
//! Each message is a JSON text preceded by its length as 4 bytes (little endian).
//! Anything meant for a human goes to stderr, because stdout belongs to the protocol.
//!
//! The extension can ask for a reverse proxy for a local server (`start`), and while it runs the
//! helper sends an event for every request and response that goes through it. A request of the log
//! can be sent again (`replay`).

mod proxy;
mod replay;

use proxy::{parse_target, Emit, Headers, Proxy};
use serde::{Deserialize, Serialize};
use std::io::{self, Read, Write};
use std::sync::{Arc, Mutex};

/// The browser never sends the helper more than this, so anything bigger is a bug or an attack.
const MAX_MESSAGE: usize = 1024 * 1024;

#[derive(Debug, Deserialize, PartialEq)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Request {
    Ping,
    Start {
        listen: u16,
        target: String,
    },
    Stop,
    Replay {
        method: String,
        path: String,
        #[serde(default)]
        headers: Headers,
        #[serde(default)]
        body: String,
    },
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Response {
    Pong { version: &'static str },
    Started { listen: u16, target: String },
    Stopped,
    Replayed,
    Error { message: String },
}

/// What the helper keeps between messages.
#[derive(Default)]
struct State {
    proxy: Option<Proxy>,
}

fn error(message: impl Into<String>) -> Response {
    Response::Error {
        message: message.into(),
    }
}

/// Turns the bytes of one message into the answer to send back.
fn handle(body: &[u8], state: &mut State, emit: &Emit) -> Response {
    match serde_json::from_slice::<Request>(body) {
        Ok(Request::Ping) => Response::Pong {
            version: env!("CARGO_PKG_VERSION"),
        },
        Ok(Request::Start { listen, target }) => {
            if state.proxy.is_some() {
                return error("the proxy is already running");
            }
            let target = match parse_target(&target) {
                Ok(target) => target,
                Err(message) => return error(message),
            };
            if target.port == listen {
                return error("the proxy cannot listen on the port of your server");
            }
            let shown = target.display();
            match Proxy::start(listen, target, emit.clone()) {
                Ok(proxy) => {
                    let listen = proxy.port();
                    state.proxy = Some(proxy);
                    Response::Started {
                        listen,
                        target: shown,
                    }
                }
                Err(failure) if failure.kind() == io::ErrorKind::AddrInUse => {
                    error(format!("port {listen} is already in use"))
                }
                Err(failure) => error(format!("could not listen on port {listen}: {failure}")),
            }
        }
        Ok(Request::Stop) => {
            state.proxy = None;
            Response::Stopped
        }
        Ok(Request::Replay {
            method,
            path,
            headers,
            body,
        }) => match &state.proxy {
            None => error("the proxy is not running"),
            Some(proxy) => match replay::send(proxy.port(), &method, &path, &headers, &body) {
                Ok(()) => Response::Replayed,
                Err(message) => error(message),
            },
        },
        Err(failure) => error(format!("unknown or invalid message: {failure}")),
    }
}

/// Reads one message. Returns `None` when the browser has closed the connection.
fn read_message(input: &mut impl Read) -> io::Result<Option<Vec<u8>>> {
    let mut length = [0u8; 4];
    match input.read_exact(&mut length) {
        Ok(()) => {}
        Err(error) if error.kind() == io::ErrorKind::UnexpectedEof => return Ok(None),
        Err(error) => return Err(error),
    }

    let length = u32::from_le_bytes(length) as usize;
    if length > MAX_MESSAGE {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            format!("message of {length} bytes is too big"),
        ));
    }

    let mut body = vec![0u8; length];
    input.read_exact(&mut body)?;
    Ok(Some(body))
}

fn write_message(output: &mut impl Write, message: &impl Serialize) -> io::Result<()> {
    let body = serde_json::to_vec(message)?;
    output.write_all(&(body.len() as u32).to_le_bytes())?;
    output.write_all(&body)?;
    output.flush()
}

type Out = Arc<Mutex<io::Stdout>>;

/// Everything that goes to the browser passes here, so messages from different threads never mix.
fn send(out: &Out, message: &impl Serialize) -> io::Result<()> {
    let mut stdout = out.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
    write_message(&mut *stdout, message)
}

fn main() -> io::Result<()> {
    let mut input = io::stdin().lock();
    let out: Out = Arc::new(Mutex::new(io::stdout()));
    let emit: Emit = {
        let out = out.clone();
        Arc::new(move |event| {
            let _ = send(&out, &event);
        })
    };
    let mut state = State::default();

    while let Some(body) = read_message(&mut input)? {
        send(&out, &handle(&body, &mut state, &emit))?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    fn quiet() -> Emit {
        Arc::new(|_| {})
    }

    fn reply(body: &[u8]) -> Response {
        handle(body, &mut State::default(), &quiet())
    }

    fn frame(text: &str) -> Vec<u8> {
        let mut bytes = (text.len() as u32).to_le_bytes().to_vec();
        bytes.extend_from_slice(text.as_bytes());
        bytes
    }

    #[test]
    fn ping_gets_a_pong_with_the_version() {
        let answer = reply(br#"{"type":"ping"}"#);
        assert_eq!(
            answer,
            Response::Pong {
                version: env!("CARGO_PKG_VERSION")
            }
        );
    }

    #[test]
    fn unknown_type_is_an_error() {
        assert!(matches!(
            reply(br#"{"type":"nope"}"#),
            Response::Error { .. }
        ));
    }

    #[test]
    fn text_that_is_not_json_is_an_error() {
        assert!(matches!(reply(b"hola"), Response::Error { .. }));
        assert!(matches!(reply(b""), Response::Error { .. }));
        assert!(matches!(reply(b"{}"), Response::Error { .. }));
    }

    #[test]
    fn reads_one_message_and_then_the_end() {
        let mut input = Cursor::new(frame(r#"{"type":"ping"}"#));
        let first = read_message(&mut input).unwrap();
        assert_eq!(first.as_deref(), Some(&br#"{"type":"ping"}"#[..]));
        assert!(read_message(&mut input).unwrap().is_none());
    }

    #[test]
    fn reads_several_messages_in_a_row() {
        let mut bytes = frame(r#"{"type":"ping"}"#);
        bytes.extend(frame(r#"{"type":"ping"}"#));
        let mut input = Cursor::new(bytes);
        assert!(read_message(&mut input).unwrap().is_some());
        assert!(read_message(&mut input).unwrap().is_some());
        assert!(read_message(&mut input).unwrap().is_none());
    }

    #[test]
    fn a_message_cut_short_is_an_error() {
        let mut bytes = frame(r#"{"type":"ping"}"#);
        bytes.truncate(bytes.len() - 3);
        assert!(read_message(&mut Cursor::new(bytes)).is_err());
    }

    #[test]
    fn a_huge_length_is_refused_without_allocating_it() {
        let bytes = u32::MAX.to_le_bytes().to_vec();
        let error = read_message(&mut Cursor::new(bytes)).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::InvalidData);
    }

    #[test]
    fn writes_the_length_first() {
        let mut out = Vec::new();
        write_message(&mut out, &Response::Pong { version: "1.2.3" }).unwrap();
        let body = br#"{"type":"pong","version":"1.2.3"}"#;
        assert_eq!(&out[..4], &(body.len() as u32).to_le_bytes());
        assert_eq!(&out[4..], &body[..]);
    }

    #[test]
    fn the_proxy_starts_once_and_stops() {
        let mut state = State::default();
        let emit = quiet();
        let mut ask = |text: &str| handle(text.as_bytes(), &mut state, &emit);

        let started = ask(r#"{"type":"start","listen":0,"target":"http://localhost:3000"}"#);
        assert!(
            matches!(&started, Response::Started { listen, target } if *listen != 0 && target == "localhost:3000")
        );

        let again = ask(r#"{"type":"start","listen":0,"target":"localhost:3000"}"#);
        assert!(
            matches!(&again, Response::Error { message } if message.contains("already running"))
        );

        assert_eq!(ask(r#"{"type":"stop"}"#), Response::Stopped);
        assert_eq!(ask(r#"{"type":"stop"}"#), Response::Stopped);

        // After stopping it can start again
        let restarted = ask(r#"{"type":"start","listen":0,"target":"localhost:3000"}"#);
        assert!(matches!(restarted, Response::Started { .. }));
    }

    #[test]
    fn start_refuses_what_it_should() {
        let refuse = |text: &str| match reply(text.as_bytes()) {
            Response::Error { message } => message,
            other => panic!("expected an error, got {other:?}"),
        };
        assert!(
            refuse(r#"{"type":"start","listen":8080,"target":"example.com:80"}"#)
                .contains("this computer")
        );
        assert!(
            refuse(r#"{"type":"start","listen":3000,"target":"localhost:3000"}"#)
                .contains("port of your server")
        );
        assert!(refuse(r#"{"type":"start","listen":8080}"#).contains("invalid"));
        assert!(
            refuse(r#"{"type":"start","listen":70000,"target":"localhost:3000"}"#)
                .contains("invalid")
        );
    }

    #[test]
    fn a_port_in_use_is_reported() {
        let taken = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = taken.local_addr().unwrap().port();
        let text = format!(
            r#"{{"type":"start","listen":{port},"target":"localhost:{}"}}"#,
            port.wrapping_add(1).max(1024)
        );
        match reply(text.as_bytes()) {
            Response::Error { message } => assert!(message.contains("already in use"), "{message}"),
            other => panic!("expected an error, got {other:?}"),
        }
    }

    #[test]
    fn replay_needs_the_proxy_and_a_valid_request() {
        let mut state = State::default();
        let emit = quiet();
        let mut ask = |text: &str| handle(text.as_bytes(), &mut state, &emit);

        let request =
            r#"{"type":"replay","method":"GET","path":"/a","headers":[["X-A","1"]],"body":""}"#;
        assert!(
            matches!(ask(request), Response::Error { message } if message.contains("not running"))
        );

        ask(r#"{"type":"start","listen":0,"target":"localhost:3000"}"#);
        assert_eq!(ask(request), Response::Replayed);
        assert!(matches!(
            ask(r#"{"type":"replay","method":"GET","path":"no-slash"}"#),
            Response::Error { .. }
        ));
        // Headers and body are optional
        assert_eq!(
            ask(r#"{"type":"replay","method":"GET","path":"/"}"#),
            Response::Replayed
        );
        assert!(matches!(
            ask(r#"{"type":"replay","method":"GET"}"#),
            Response::Error { message } if message.contains("invalid")
        ));
    }

    #[test]
    fn a_replayed_request_reaches_the_server_and_is_logged_again() {
        use std::net::TcpListener;
        use std::sync::mpsc;

        let server = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = server.local_addr().unwrap().port();
        let (sender, receiver) = mpsc::channel();
        std::thread::spawn(move || {
            for stream in server.incoming().take(1) {
                let mut stream = stream.unwrap();
                let mut got = Vec::new();
                let mut chunk = [0u8; 4096];
                while !got.windows(4).any(|w| w == b"\r\n\r\n") {
                    let n = stream.read(&mut chunk).unwrap();
                    got.extend_from_slice(&chunk[..n]);
                }
                sender
                    .send(String::from_utf8_lossy(&got).into_owned())
                    .unwrap();
                stream
                    .write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok")
                    .unwrap();
            }
        });

        let events = Arc::new(Mutex::new(Vec::new()));
        let sink = events.clone();
        let emit: Emit = Arc::new(move |event| sink.lock().unwrap().push(event));
        let mut state = State::default();
        let start = format!(r#"{{"type":"start","listen":0,"target":"localhost:{port}"}}"#);
        assert!(matches!(
            handle(start.as_bytes(), &mut state, &emit),
            Response::Started { .. }
        ));

        let request =
            r#"{"type":"replay","method":"GET","path":"/again?x=1","headers":[["X-Mine","yes"]]}"#;
        assert_eq!(
            handle(request.as_bytes(), &mut state, &emit),
            Response::Replayed
        );

        let received = receiver
            .recv_timeout(std::time::Duration::from_secs(5))
            .unwrap();
        assert!(
            received.starts_with("GET /again?x=1 HTTP/1.1\r\n"),
            "{received}"
        );
        assert!(received.contains("X-Mine: yes\r\n"));

        for _ in 0..300 {
            if events.lock().unwrap().len() >= 2 {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(10));
        }
        let log = events.lock().unwrap();
        assert!(matches!(&log[0], proxy::Event::Request { path, .. } if path == "/again?x=1"));
        assert!(matches!(
            &log[1],
            proxy::Event::Response { status: 200, .. }
        ));
    }
}
