# Paint Protocol

Shared TypeScript communication contracts for paint selection
and NFC operations.

## Development

```bash
npx nx test paint-protocol
npx nx lint paint-protocol
npx nx typecheck paint-protocol
```

## Public API

Import from `@application-platform/paint-protocol`.

### Events

| Export       | Purpose                                    |
| ------------ | ------------------------------------------ |
| `PaintEvent` | Paint selection and synchronization events |
| `NfcEvent`   | NFC reader, tag and learning events        |

### NFC Models

| Export                    | Purpose                                 |
| ------------------------- | --------------------------------------- |
| `NfcReaderState`          | Reader connection state                 |
| `NfcStatus`               | Reader status                           |
| `NfcTagDetection`         | Detected NFC tag                        |
| `NfcLearningRequest`      | Learning session request                |
| `NfcLearningState`        | Learning session state                  |
| `NfcLearningTagDetection` | Tag detection during a learning session |
| `NfcLearningErrorCode`    | Learning error codes                    |
| `NfcLearningError`        | Learning error payload                  |

## Dependencies

- [Paint](../../shared/paint) – shared paint identifiers.

## Architecture

The library defines shared event names and payload types
independently of transport and application implementations.

Consumers should use the exported event constants to keep
communication contracts consistent across applications.

## Documentation

- [Stream Overlay Server](../../../apps/stream-overlay-server)
- [NFC Paint Selection](../../../apps/stream-overlay-server/docs/nfc.md)
