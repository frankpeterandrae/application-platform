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

| Export                   | Purpose                                      |
| ------------------------ | -------------------------------------------- |
| `PROTOCOL_VERSION`       | Current communication protocol version       |
| `ClientToServer`         | Union of supported client messages           |
| `ServerToClient`         | Union of supported server messages           |
| `Z21CommandName`         | Client command names and their literal union |
| `Z21ServerMessageName`   | Server message names and their literal union |
| `CommandMessage`         | Client command with request identifier       |
| `ReplayMessage`          | Server response with request identifier      |
| `Message`                | Informational message                        |
| `MessageValidator`       | Runtime message validation                   |
| `CLIENT_TO_SERVER_TYPES` | Derived runtime lookup of client commands    |
| `SERVER_TO_CLIENT_TYPES` | Derived runtime lookup of server messages    |

Individual command and event models are also exported.

## Dependencies

- [Shared](../shared) – common domain types and payloads.

## Message Names

Use `Z21CommandName` and `Z21ServerMessageName` when creating,
sending or handling protocol messages.

Both objects are also exported as literal union types.

### Creating a client command

```typescript
import { Z21CommandName, type LocoDrive } from '@application-platform/protocol';

const command = {
	type: Z21CommandName.LOCO_DRIVE,
	payload: {
		requestId: crypto.randomUUID(),
		addr: 3,
		speedStep: 42,
		dir: 'FWD',
		steps: 128
	}
} satisfies LocoDrive;
```

### Handling a server message

```typescript
import { Z21ServerMessageName, type ServerToClient } from '@application-platform/protocol';

const isTrackPowerEnabled = (message: ServerToClient): boolean => {
	return message.type === Z21ServerMessageName.TRACK_POWER && message.payload.powerOn;
};
```

TypeScript narrows the payload type based on the message
discriminator.

Internal Z21 events are defined separately through `Z21EventName`
in `@application-platform/z21-shared`.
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

## Extending the Protocol

When adding a new protocol message:

1. Define the message model in the corresponding client or server directory.
2. Export the model through the public API.
3. Add the model to `ClientToServer` or `ServerToClient`.
4. Register its name in `Z21CommandName` or `Z21ServerMessageName`.
5. Update runtime validation and affected message handlers.
6. Extend the protocol tests with an independent message example.

The runtime lookup objects are derived automatically from the
registered message names.

Protocol tests verify message name uniqueness, completeness and
type consistency. Independent examples with explicit message
strings help detect unintended changes to the WebSocket format.

Changes to existing message names require a protocol compatibility
review.

## Documentation

- [Z21 UI](../../../apps/z21-ui)
- [Z21 Server](../../../apps/z21-server)
- [Z21 Hardware Integration](../z21)
