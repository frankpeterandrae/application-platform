# Shared WebSocket Client

Platform-independent WebSocket client providing connection
management, automatic reconnection and idle connection detection.

Compatible with browser WebSockets and Node.js socket
implementations that satisfy the shared socket interface.

## Development

```bash
npx nx test shared-websocket-client
npx nx lint shared-websocket-client
npx nx typecheck shared-websocket-client
```

## Public API

Import from `@application-platform/shared-websocket-client`.

| Export            | Purpose                               |
| ----------------- | ------------------------------------- |
| `WebSocketClient` | WebSocket connection management       |
| `ConnectionState` | Supported connection states           |
| `Socket`          | Platform-independent socket interface |

## Usage

```typescript
import { WebSocketClient } from '@application-platform/shared-websocket-client';

const client = new WebSocketClient('ws://localhost:3000/ws', {
	create: (url) => new WebSocket(url),
	state: (state) => console.log(state),
	message: (data) => console.log(data),
	retry: () => true
});

client.start();
```

Call `client.stop()` when the connection is no longer required.

## Configuration

| Option        | Purpose                                     |
| ------------- | ------------------------------------------- |
| `create`      | Socket factory                              |
| `state`       | Connection state callback                   |
| `message`     | Incoming text message callback              |
| `retry`       | Reconnection policy                         |
| `idleTimeout` | Optional inactivity timeout in milliseconds |

## Connection States

| State          | Description                            |
| -------------- | -------------------------------------- |
| `disconnected` | No active connection                   |
| `connecting`   | Establishing the initial connection    |
| `connected`    | Connection established                 |
| `reconnecting` | Waiting for or attempting reconnection |
| `stopped`      | Connection explicitly stopped          |

## Reconnection

Failed connections are retried according to the supplied
retry policy.

Reconnection uses exponential backoff with randomized delays
and a maximum delay of 30 seconds.

A successful connection resets the retry counter.

Calling `stop()` cancels pending connection attempts
and closes the active socket.

## Message Handling

The `send()` method returns a boolean indicating whether
the message was sent successfully.

Messages are never buffered or replayed automatically.

The consuming application is responsible for:

- Message serialization and deserialization.
- Application-specific protocol validation.
- State synchronization after reconnection.
- Handling failed send operations.

## Idle Timeout

Enable `idleTimeout` only for endpoints that provide regular
incoming traffic.

An inactive connection may otherwise be closed and
re-established unnecessarily.
