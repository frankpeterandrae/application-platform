# Stream Overlay Data Access

Angular services providing reactive application state,
WebSocket communication and NFC management.

## Development

```bash
npx nx test stream-overlay-data-access
npx nx lint stream-overlay-data-access
npx nx typecheck stream-overlay-data-access
```

## Public API

Import from `@application-platform/stream-overlay-data-access`.

| Export               | Purpose                                 |
| -------------------- | --------------------------------------- |
| `WebSocketService`   | Backend connection and event handling   |
| `WebSocketMessage`   | Generic WebSocket message structure     |
| `StreamStateService` | Stream information and state management |
| `PaintService`       | Current paint selection                 |
| `NfcService`         | NFC reader status and tag detection     |
| `NfcTagApiService`   | HTTP access to NFC assignments          |
| `NfcTagService`      | NFC assignment management               |
| `NfcLearningService` | NFC learning session management         |

## Dependencies

- [Paint](../../shared/paint) – shared paint models.
- [Paint Protocol](../paint-protocol) – paint and NFC events.
- [Interfaces](../../shared/interfaces) – stream events and state models.
- [WebSocket Client](../../shared/websocket-client) – connection management.

## WebSocket Communication

The service connects to `ws://localhost:3000/ws`.

Connection state is exposed through two signals:

- `connected` – the WebSocket connection is established.
- `ready` – all pending state synchronization requests are complete
  and the connection is established.

Registered state queries are repeated automatically after reconnection.

Commands are never replayed automatically to prevent duplicate
operations and unintended state changes.

## Documentation

- [Stream Overlay Server](../../../apps/stream-overlay-server)
- [NFC Paint Selection](../../../apps/stream-overlay-server/docs/nfc.md)
