# Z21 Protocol

Shared TypeScript communication contracts for WebSocket
communication between the Z21 UI and Z21 Server.

## Development

```bash
npx nx test protocol
npx nx lint protocol
npx nx typecheck protocol
```

## Public API

Import from `@application-platform/protocol`.

| Export                   | Purpose                                 |
| ------------------------ | --------------------------------------- |
| `PROTOCOL_VERSION`       | Current communication protocol version  |
| `ClientToServer`         | Supported client messages               |
| `ServerToClient`         | Supported server messages               |
| `CommandMessage`         | Client command with request identifier  |
| `ReplayMessage`          | Server response with request identifier |
| `Message`                | Informational message                   |
| `MessageValidator`       | Runtime message validation              |
| `CLIENT_TO_SERVER_TYPES` | Supported client message types          |
| `SERVER_TO_CLIENT_TYPES` | Supported server message types          |

Individual command and event models are also exported.

## Dependencies

- [Shared](../shared) – common domain types and payloads.

## Message Format

Messages contain a type discriminator and a payload.

The discriminator follows the pattern `<domain>.<role>.<action>`.

Example:

```json
{
	"type": "loco.command.drive",
	"payload": {
		"requestId": "example-request",
		"addr": 3,
		"speedStep": 42,
		"dir": "FWD",
		"steps": 128
	}
}
```

Commands and corresponding replay messages include a
`requestId` for request correlation.

## Supported Operations

- Session initialization.
- Locomotive speed, direction and functions.
- Emergency stop and track power control.
- Turnout control.
- CV programming and Programming on Main (PoM).
- Command station information and feedback.

## Validation

Client messages are validated against supported message types,
payload structures and applicable value ranges.

Server messages are currently validated by message type only.

## Documentation

- [Z21 UI](../../../apps/z21-ui)
- [Z21 Server](../../../apps/z21-server)
- [Z21 Hardware Integration](../z21)
