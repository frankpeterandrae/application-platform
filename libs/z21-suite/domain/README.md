# Z21 Domain

Platform-independent domain logic and in-memory state management
for the Z21 command station and connected locomotives.

## Development

```bash
npx nx test z21-suite-domain
npx nx lint z21-suite-domain
npx nx typecheck z21-suite-domain
```

## Public API

Import from `@application-platform/z21-suite-domain`.

| Export               | Purpose                                |
| -------------------- | -------------------------------------- |
| `LocoManager`        | Locomotive state management            |
| `LocoState`          | Locomotive state representation        |
| `CommandStationInfo` | Command station information            |
| `TrackStatusManager` | Track power and fault state management |
| `TrackStatus`        | Current track status                   |
| `TrackStatusSource`  | Source of a track status update        |
| `XBusVersion`        | X-Bus version information              |
| `FirmwareVersion`    | Firmware version information           |

## Dependencies

- [Shared](../shared) – common types and event payloads.

## State Management

### Locomotives

The locomotive manager maintains states by locomotive address.

- Normalized speed and direction.
- Function states.
- Emergency stop state.
- Locomotive information subscriptions.
- State synchronization with command station feedback.

### Command Station

The command station information includes hardware type,
firmware version, X-Bus version and command station code.

### Track Status

The track status manager maintains the latest reported state
and its protocol source.

- Track power.
- Emergency stop.
- Programming mode.
- Short circuit.
