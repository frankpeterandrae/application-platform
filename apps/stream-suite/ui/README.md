# Stream Suite UI

Angular application providing a streaming dashboard, paint management
and browser-based overlays for OBS.

## Development

```bash
npx nx serve stream-ui
npx nx build stream-ui
npx nx test stream-ui
npx nx e2e stream-ui-e2e
```

The development server automatically starts the Stream Suite Server.

Available at http://localhost:4220.

## Architecture

- [Dashboard](../../../libs/stream-suite/dashboard) – streaming controls and paint management.
- [Overlay](../../../libs/stream-suite/overlay) – OBS overlay components.
- [Data Access](../../../libs/stream-suite/data-access) – backend communication and application state.

## Overlay Routes

| Route                    | Purpose        |
| ------------------------ | -------------- |
| `/overlay/header`        | Stream header  |
| `/overlay/current-paint` | Selected paint |
| `/overlay/webcam-frame`  | Webcam frame   |
| `/overlay/scene-frame`   | Scene frame    |

## Configuration

The development proxy forwards REST requests to `http://localhost:3000`.
The WebSocket client connects to `ws://localhost:3000/ws`.

See the [server documentation](../server/README.md)
for database, NFC and Twitch configuration.
