# Skiff helper

A small program written in Rust that the Skiff extension talks to through
[native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging).
It lets Skiff do what an extension cannot, like listening on a local port. It has no dependencies besides
`serde`, and the proxy uses only the standard library.

## How it talks

The browser starts the helper and sends it messages over stdin. Each message is a JSON text with its
length in front, as 4 bytes (little endian). The helper answers on stdout in the same way.
Anything meant for a human goes to stderr, because stdout belongs to the protocol.
A message bigger than 1 MiB is refused and the helper stops. When the browser closes the connection,
the helper (and its proxy) ends.

| Message | Answer |
| --- | --- |
| `{"type":"ping"}` | `{"type":"pong","version":"0.3.0"}` |
| `{"type":"start","listen":8080,"target":"localhost:3000"}` | `{"type":"started","listen":8080,"target":"localhost:3000"}` |
| `{"type":"stop"}` | `{"type":"stopped"}` |
| `{"type":"replay","method":"GET","path":"/a?b=1","headers":[["Accept","text/html"]],"body":""}` | `{"type":"replayed"}` |
| anything else | `{"type":"error","message":"..."}` |

## The proxy

`start` makes the helper listen on a port of this computer (127.0.0.1 only) and forward every request to
the target. While it runs, the helper sends an event for each request and each response:

| Event | Fields |
| --- | --- |
| `request` | `id`, `method`, `path`, `headers`, `body`, `body_size`, `binary`, `truncated` |
| `response` | `id`, `status`, `headers`, `body`, `body_size`, `binary`, `truncated`, `ms` |
| `failed` | `id`, `message`, `ms` (the target did not answer; the client gets a 502 or a 504) |

What it does and does not do:

- Plain HTTP/1.1 only, and only for targets on this computer (`localhost`, `127.x.x.x`, `[::1]`).
  It cannot be pointed at anything else.
- One request per connection: the target is asked to close after answering (`Connection: close`) and the
  `Host` header is changed to the target's.
- It asks the target for no compression (`Accept-Encoding: identity`), so bodies can be read in the log.
- Answers go to the client as they arrive, so streaming responses keep working. The log keeps the first
  2 MiB of an answer and sends the first 100 KiB of a body in the event. Binary and compressed bodies
  are reported but not sent.
- WebSockets and other upgrades (like Vite's hot reload) go through as a tunnel. The handshake is logged,
  and what travels afterwards is not.
- Request bodies up to 8 MiB are accepted.

## Sending a request again

`replay` sends a request of the log again. The helper writes it to its own proxy, as a browser would, so
the new request goes through the same path and shows up in the log with its own answer. `headers` and `body`
are optional. The helper answers `replayed` as soon as the request is on its way and does not wait for the
answer of the server. It answers an error if the proxy is not running, and it refuses a request that is not
well formed (a method with anything but letters, a path that does not start with `/`, a header with a line
break) or that asks for an upgrade. The headers that belong to the connection (`Host`, `Content-Length`,
`Connection`, `Accept-Encoding`...) are not copied, because the proxy writes its own.

## Install (Windows)

You need [Rust](https://rustup.rs). Open the Inspector tab of Skiff: it shows the exact command for your
installation, which is this one with the id of your extension:

```powershell
powershell -ExecutionPolicy Bypass -File .\helper\install.ps1 -ExtensionId <id>
```

It builds the helper, writes its manifest in `%LOCALAPPDATA%\Skiff` and registers it for Brave, Chrome and
Edge under the name `com.skiffbrowser.helper`. Use `-Browser brave` to register just one of them.
Only the extension with that id is allowed to start the helper. After updating Skiff, run the command again
to build the new version of the helper.

To remove it:

```powershell
powershell -ExecutionPolicy Bypass -File .\helper\install.ps1 -Remove
```

## Develop

```bash
cd helper
cargo test
cargo clippy --all-targets -- -D warnings
cargo fmt --check
```
