# Z21 Server Utils

Node.js infrastructure for serving static application files
and managing WebSocket connections.

## Development

```bash
npx nx test server-utils
npx nx lint server-utils
npx nx typecheck server-utils
```

## Public API

Import from `@application-platform/server-utils`.

| Export              | Purpose                                   |
| ------------------- | ----------------------------------------- |
| `StaticFileServer`  | Static HTTP file serving                  |
| `WsServer`          | WebSocket connection management           |
| `MessageHandler`    | Incoming message handler                  |
| `ConnectHandler`    | Client connection handler                 |
| `DisconnectHandler` | Client disconnection handler              |
| `AliveWebSocket`    | WebSocket with connection health tracking |

## Dependencies

- Node.js – HTTP server and file system access.
- `ws` – WebSocket server implementation.

## Static File Server

The static file server serves application files from a
configured public directory.

Unknown application routes fall back to `index.html`
to support client-side routing.

## WebSocket Server

The WebSocket server attaches to an existing HTTP server.

### Features

- Client connection and disconnection handling.
- Incoming message handling.
- Direct messages to individual clients.
- Broadcasting to connected clients.
- Connection health monitoring.
- Server shutdown and resource cleanup.

### Heartbeat

Connection health is monitored using WebSocket ping and
pong messages at a default interval of 30 seconds.

## Documentation

- [Z21 Server](../../../apps/z21-server)
