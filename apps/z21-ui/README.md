# Z21 UI

Angular application for controlling a model railway through the Z21 Server.

## Development

```bash
npx nx serve z21-ui
npx nx build z21-ui
npx nx test z21-ui
npx nx e2e z21-ui-e2e
```

Available at http://127.0.0.1:4210.

## Features

- Locomotive speed, direction and functions
- Emergency stop and track power control
- Turnout control
- CV reading and programming

## Architecture

- [Protocol](../../libs/z21-suite/protocol) – WebSocket communication protocol.
- [Shared](../../libs/z21-suite/shared) – shared types.

## Backend Connection

The UI connects to the WebSocket endpoint `/ws` on the same origin.

The standalone development server does not currently proxy this connection
to the Z21 Server.

For integrated operation and packaging, see the
[Z21 Server documentation](../z21-server/README.md).
