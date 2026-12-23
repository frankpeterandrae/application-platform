# Stream Suite Protocol

Shared TypeScript communication contracts for stream state
synchronization, paint selection and NFC operations.

## Development

```bash
npx nx test stream-suite-protocol
npx nx lint stream-suite-protocol
npx nx typecheck stream-suite-protocol
```

## Public API

Import from `@application-platform/stream-suite-protocol`.

### Events

| Export        | Purpose                                                     |
| ------------- | ----------------------------------------------------------- |
| `PaintEvent`  | Paint selection and synchronization events                  |
| `NfcEvent`    | NFC reader, tag and learning events                         |
| `StreamEvent` | WebSocket event names used for stream state synchronization |

### NFC Models

| Export                    | Purpose                                              |
| ------------------------- | ---------------------------------------------------- |
| `NfcReaderState`          | Reader connection state                              |
| `NfcStatus`               | Reader status                                        |
| `NfcTagDetection`         | Detected NFC tag                                     |
| `NfcLearningRequest`      | Learning session request                             |
| `NfcLearningState`        | Learning session state                               |
| `NfcLearningTagDetection` | Tag detection during a learning session              |
| `NfcLearningErrorCode`    | Learning error codes                                 |
| `NfcLearningError`        | Learning error payload                               |
| `StreamState`             | Represents the transient state of the current stream |

## Dependencies

- [Paint](../../shared/paint) – shared paint identifiers.

## Architecture

The library defines shared event names and payload types
independently of transport and application implementations.

Consumers should use the exported event constants to keep
communication contracts consistent across applications.

## Documentation

- [Stream Suite Server](../../../apps/stream-suite/server)
- [NFC Paint Selection](../../../apps/stream-suite/server/docs/nfc.md)
