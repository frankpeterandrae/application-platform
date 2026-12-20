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
`requestId` for request correlation. The initial `SESSION_READY`
message uses an empty request identifier.

## Supported Operations

- Session initialization.
- Locomotive speed, direction and functions.
- Emergency stop and track power control.
- Turnout control.
- CV programming and Programming on Main (PoM).
- Command station information and feedback.

## Validation

The `MessageValidator` provides runtime type guards for both
directions of the WebSocket protocol.

| Method                    | Validates                         |
| ------------------------- | --------------------------------- |
| `isClientToServerMessage` | Commands received from clients    |
| `isServerToClientMessage` | Messages received from the server |

Both methods accept `unknown` values and narrow them to the
corresponding TypeScript message union after successful validation.

### Validation rules

The validator checks:

- Recognized message types.
- Presence and structure of the payload.
- Required and optional properties.
- Primitive value types and supported enumeration values.
- Applicable numeric ranges and integer constraints.
- Nested structures such as locomotive function maps.
- Request identifiers where required by the message contract.

Additional payload properties are permitted.

### Server message validation

| Message type       | Validated payload properties                            |
| ------------------ | ------------------------------------------------------- |
| `CV_RESULT`        | Request ID, CV address and byte value                   |
| `CV_NACK`          | Request ID and error message                            |
| `SESSION_READY`    | Request ID, protocol version and optional server time   |
| `LOCO_STATE`       | Address, speed, direction, functions and emergency stop |
| `LOCO_E_STOP`      | Locomotive address                                      |
| `TURNOUT_STATE`    | Turnout address and state                               |
| `FEEDBACK_CHANGED` | Feedback source, address and binary value               |
| `TRACK_POWER`      | Track power and fault flags                             |
| `SYSTEM_STOP`      | Payload object without additional required fields       |
| `FIRMWARE_VERSION` | Major and minor firmware version                        |
| `HARDWARE_INFO`    | Known hardware type or `UNKNOWN`                        |
| `X_BUS_VERSION`    | X-Bus version and command station identifier            |
| `Z21_CODE`         | Command station code                                    |
| `Z21_RX`           | Hexadecimal frame representation and diagnostic arrays  |

### Validation boundaries

- Initial `SESSION_READY` messages may contain an empty request ID.
- `LOCO_STATE` accepts finite numeric speed values. Speed-step
  ranges and normalization are tracked separately in
  [#134](https://github.com/frankpeterandrae/application-platform-tasks/issues/134).
- Feedback addresses must be non-negative safe integers.
  Bus-specific address ranges are currently not enforced.
- `Z21_RX` validates `datasets` and `events` as arrays without
  inspecting their individual entries. Truncated hexadecimal
  representations may end with an ellipsis (`…`).

### Example

```typescript
import { MessageValidator, Z21ServerMessageName } from '@application-platform/protocol';

const message: unknown = {
	type: Z21ServerMessageName.TRACK_POWER,
	payload: {
		powerOn: true,
		emergencyStop: false,
		programmingMode: false,
		shortCircuit: false
	}
};

if (MessageValidator.isServerToClientMessage(message)) {
	// TypeScript now treats message as ServerToClient.
}
```

### Handling invalid messages

Applications validate incoming messages at the WebSocket boundary
before forwarding them to application handlers.

The Z21 UI discards malformed JSON, unknown message types and
invalid payloads. Rejected messages leave the last valid application
state and message history unchanged.

The WebSocket client logs a warning containing the rejection reason
without including the rejected payload. Subsequent valid messages
continue to be processed normally.

## Extending the Protocol

When adding a new protocol message:

1. Define the message model in the corresponding client or server directory.
2. Export the model through the public API.
3. Add the model to `ClientToServer` or `ServerToClient`.
4. Register its name in `Z21CommandName` or `Z21ServerMessageName`.
5. Implement payload validation in the corresponding `MessageValidator` method.
6. Update affected message handlers.
7. Add tests for valid messages, missing properties, invalid types
   and applicable boundary values.
8. Update the protocol documentation.

The runtime lookup objects are derived automatically from the
registered message names.

Protocol tests verify message name uniqueness, completeness and
type consistency. Independent examples with explicit message
strings help detect unintended changes to the WebSocket format.

Changes to existing message names or payload requirements require
a protocol compatibility review.

## Documentation

- [Z21 UI](../../../apps/z21-ui)
- [Z21 Server](../../../apps/z21-server)
- [Z21 Hardware Integration](../z21)
