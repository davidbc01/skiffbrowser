# Skiff helper

A small program written in Rust that the Skiff extension talks to through
[native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging).
It lets Skiff do what an extension cannot, like listening on a local port. For now it only answers a `ping`.

## How it talks

The browser starts the helper and sends it messages over stdin. Each message is a JSON text with its
length in front, as 4 bytes (little endian). The helper answers on stdout in the same way.
Anything meant for a human goes to stderr, because stdout belongs to the protocol.

| Message | Answer |
| --- | --- |
| `{"type":"ping"}` | `{"type":"pong","version":"0.1.0"}` |
| anything else | `{"type":"error","message":"..."}` |

A message bigger than 1 MiB is refused and the helper stops.

## Install (Windows)

You need [Rust](https://rustup.rs). Open the Inspector tab of Skiff: it shows the exact command for your
installation, which is this one with the id of your extension:

```powershell
powershell -ExecutionPolicy Bypass -File .\helper\install.ps1 -ExtensionId <id>
```

It builds the helper, writes its manifest in `%LOCALAPPDATA%\Skiff` and registers it for Brave, Chrome and
Edge under the name `com.skiffbrowser.helper`. Use `-Browser brave` to register just one of them.
Only the extension with that id is allowed to start the helper.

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