# Stream Overlay UI

Angular application providing a streaming dashboard, paint management
and browser-based overlays for OBS.

## Development

```bash
npx nx serve stream-overlay-ui
npx nx build stream-overlay-ui
npx nx test stream-overlay-ui
npx nx e2e stream-overlay-ui-e2e
```

The development server automatically starts the Stream Overlay Server.

Available at http://localhost:4220.

## Architecture

- [Dashboard](../../libs/stream-overlay/dashboard) – streaming controls and paint management.
- [Overlay](../../libs/stream-overlay/overlay) – OBS overlay components.
- [Data Access](../../libs/stream-overlay/data-access) – backend communication and application state.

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

See the [server documentation](../stream-overlay-server/README.md)
for database, NFC and Twitch configuration.
