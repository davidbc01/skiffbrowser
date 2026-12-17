//! Sends again a request that went through the proxy.
//!
//! The request is sent to the proxy itself, as any browser would, so it goes through the same path
//! and shows up in the log as a new request with its own answer. The proxy only listens on this
//! computer, so a repeated request can only reach the server that the proxy was started for.

use std::io::{Read, Write};
use std::net::{Ipv4Addr, TcpStream};
use std::thread;
use std::time::Duration;

/// Headers that belong to one connection and not to the request. The proxy writes its own.
const OWN_HEADERS: [&str; 11] = [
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
    "upgrade",
];

/// How long the proxy is given to answer before the repeated request is let go.
const WAIT: Duration = Duration::from_secs(130);

fn is_token(text: &str) -> bool {
    !text.is_empty()
        && text
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"!#$%&'*+-.^_`|~".contains(&b))
}

/// Checks everything that is going to be written in the request, so nothing can break its shape.
fn validate(method: &str, path: &str, headers: &[(String, String)]) -> Result<(), String> {
    if method.len() > 16 || !method.bytes().all(|b| b.is_ascii_alphabetic()) || method.is_empty() {
        return Err("the method is not valid".into());
    }
    if !path.starts_with('/') || path.chars().any(|c| c.is_whitespace() || c.is_control()) {
        return Err("the path is not valid".into());
    }
    for (name, value) in headers {
        if !is_token(name) || value.contains(['\r', '\n', '\0']) {
            return Err(format!("the header {name:?} is not valid"));
        }
        if name.eq_ignore_ascii_case("upgrade") {
            return Err("a request that asks to change protocol cannot be repeated".into());
        }
    }
    Ok(())
}

/// The bytes of the request, as they go to the proxy.
fn build(port: u16, method: &str, path: &str, headers: &[(String, String)], body: &str) -> Vec<u8> {
    let mut out = format!("{method} {path} HTTP/1.1\r\n").into_bytes();
    for (name, value) in headers {
        if !OWN_HEADERS.iter().any(|own| name.eq_ignore_ascii_case(own)) {
            out.extend_from_slice(format!("{name}: {value}\r\n").as_bytes());
        }
    }
    out.extend_from_slice(format!("Host: 127.0.0.1:{port}\r\nConnection: close\r\n").as_bytes());
    if !body.is_empty()
        || matches!(
            method.to_ascii_uppercase().as_str(),
            "POST" | "PUT" | "PATCH"
        )
    {
        out.extend_from_slice(format!("Content-Length: {}\r\n", body.len()).as_bytes());
    }
    out.extend_from_slice(b"\r\n");
    out.extend_from_slice(body.as_bytes());
    out
}

/// Sends the request to the proxy that listens on `port` and returns without waiting for the answer.
/// The answer is read and dropped here, and the proxy reports it in the log.
pub fn send(
    port: u16,
    method: &str,
    path: &str,
    headers: &[(String, String)],
    body: &str,
) -> Result<(), String> {
    validate(method, path, headers)?;
    let bytes = build(port, method, path, headers, body);

    let mut stream = TcpStream::connect((Ipv4Addr::LOCALHOST, port))
        .map_err(|error| format!("could not reach the proxy: {error}"))?;
    let _ = stream.set_read_timeout(Some(WAIT));
    let _ = stream.set_write_timeout(Some(Duration::from_secs(10)));
    stream
        .write_all(&bytes)
        .map_err(|error| format!("could not send the request: {error}"))?;

    thread::spawn(move || {
        let mut sink = [0u8; 16 * 1024];
        while matches!(stream.read(&mut sink), Ok(n) if n > 0) {}
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::proxy::Headers;

    fn headers(pairs: &[(&str, &str)]) -> Headers {
        pairs
            .iter()
            .map(|(name, value)| (name.to_string(), value.to_string()))
            .collect()
    }

    #[test]
    fn a_normal_request_is_accepted() {
        let list = headers(&[("Accept", "text/html"), ("X-Mine", "a: b")]);
        assert!(validate("GET", "/a?b=1&c=%20", &list).is_ok());
        assert!(validate("PATCH", "/", &[]).is_ok());
    }

    #[test]
    fn what_could_break_the_request_is_refused() {
        let ok = headers(&[]);
        assert!(validate("", "/", &ok).is_err());
        assert!(validate("GE T", "/", &ok).is_err());
        assert!(validate("GET\r\nX: y", "/", &ok).is_err());
        assert!(validate("GET", "", &ok).is_err());
        assert!(validate("GET", "no-slash", &ok).is_err());
        assert!(validate("GET", "/a b", &ok).is_err());
        assert!(validate("GET", "/a\r\nX: y", &ok).is_err());
        assert!(validate("GET", "/", &headers(&[("Bad Name", "x")])).is_err());
        assert!(validate("GET", "/", &headers(&[("", "x")])).is_err());
        assert!(validate("GET", "/", &headers(&[("X", "a\r\nb: c")])).is_err());
        assert!(validate("GET", "/", &headers(&[("Upgrade", "websocket")])).is_err());
    }

    #[test]
    fn the_request_is_written_for_the_proxy() {
        let list = headers(&[
            ("Host", "localhost:3000"),
            ("Accept-Encoding", "gzip"),
            ("Content-Length", "99"),
            ("Expect", "100-continue"),
            ("Content-Type", "application/json"),
            ("Authorization", "Bearer abc"),
        ]);
        let text = String::from_utf8(build(8080, "POST", "/users", &list, "{\"a\":1}")).unwrap();
        assert!(text.starts_with("POST /users HTTP/1.1\r\n"));
        assert!(text.contains("Content-Type: application/json\r\n"));
        assert!(text.contains("Authorization: Bearer abc\r\n"));
        assert!(text.contains("Host: 127.0.0.1:8080\r\n"));
        assert!(text.contains("Content-Length: 7\r\n"));
        assert!(!text.contains("localhost:3000"));
        assert!(!text.contains("gzip"));
        assert!(!text.contains("100-continue"));
        assert!(!text.contains("99"));
        assert!(text.ends_with("\r\n\r\n{\"a\":1}"));
    }

    #[test]
    fn an_empty_post_has_a_length_and_a_get_has_none() {
        let post = String::from_utf8(build(1, "post", "/", &[], "")).unwrap();
        assert!(post.contains("Content-Length: 0\r\n"));
        let get = String::from_utf8(build(1, "GET", "/", &[], "")).unwrap();
        assert!(!get.contains("Content-Length"));
    }

    #[test]
    fn nobody_listening_is_an_error() {
        let port = std::net::TcpListener::bind("127.0.0.1:0")
            .unwrap()
            .local_addr()
            .unwrap()
            .port();
        let error = send(port, "GET", "/", &[], "").unwrap_err();
        assert!(error.contains("could not reach the proxy"), "{error}");
    }
}
