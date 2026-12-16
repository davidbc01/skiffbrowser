//! Skiff helper: a small program that the Skiff extension talks to through native messaging.
//!
//! The browser starts this program and exchanges messages with it over stdin and stdout.
//! Each message is a JSON text preceded by its length as 4 bytes (little endian).
//! Anything meant for a human goes to stderr, because stdout belongs to the protocol.

use serde::{Deserialize, Serialize};
use std::io::{self, Read, Write};

/// The browser never sends the helper more than this, so anything bigger is a bug or an attack.
const MAX_MESSAGE: usize = 1024 * 1024;

#[derive(Debug, Deserialize, PartialEq)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Request {
    Ping,
}

#[derive(Debug, Serialize, PartialEq)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Response {
    Pong { version: &'static str },
    Error { message: String },
}

/// Turns the bytes of one message into the answer to send back.
fn handle(body: &[u8]) -> Response {
    match serde_json::from_slice::<Request>(body) {
        Ok(Request::Ping) => Response::Pong {
            version: env!("CARGO_PKG_VERSION"),
        },
        Err(error) => Response::Error {
            message: format!("unknown or invalid message: {error}"),
        },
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

fn main() -> io::Result<()> {
    let mut input = io::stdin().lock();
    let mut output = io::stdout().lock();

    while let Some(body) = read_message(&mut input)? {
        write_message(&mut output, &handle(&body))?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    fn frame(text: &str) -> Vec<u8> {
        let mut bytes = (text.len() as u32).to_le_bytes().to_vec();
        bytes.extend_from_slice(text.as_bytes());
        bytes
    }

    #[test]
    fn ping_gets_a_pong_with_the_version() {
        let answer = handle(br#"{"type":"ping"}"#);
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
            handle(br#"{"type":"nope"}"#),
            Response::Error { .. }
        ));
    }

    #[test]
    fn text_that_is_not_json_is_an_error() {
        assert!(matches!(handle(b"hola"), Response::Error { .. }));
        assert!(matches!(handle(b""), Response::Error { .. }));
        assert!(matches!(handle(b"{}"), Response::Error { .. }));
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
}