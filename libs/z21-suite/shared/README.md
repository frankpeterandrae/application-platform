# Z21 Shared

Platform-independent TypeScript types, event definitions,
configuration models and logging utilities shared across
the Z21 Suite.

## Development

```bash
npx nx test z21-shared
npx nx lint z21-shared
npx nx typecheck z21-shared
```

## Public API

Import from `@application-platform/z21-shared`.

### Domain Types

- Locomotive direction and state-related types.
- Track power and fault payloads.
- Programming on Main (PoM) options.
- Server configuration.

### Protocol Types

- Z21 LAN headers.
- LAN X commands and types.
- X-Bus commands and headers.
- Protocol constants.

### Events

- Locomotive information.
- Turnout information.
- Track power and system state.
- Command station information.
- Broadcast flags.
- CV programming results and errors.
- Unknown LAN X and X-Bus messages.

### Logging

| Export                  | Purpose                  |
| ----------------------- | ------------------------ |
| `Logger`                | Shared logging interface |
| `LogLevel`              | Supported logging levels |
| `createConsoleLogger()` | Console logger creation  |

## Configuration

The `ServerConfig` type defines the Z21 Server configuration,
including HTTP, UDP, development and safety settings.

See the [Z21 Server documentation](../../../apps/z21-server)
for configuration examples.

## Architecture

This library provides common definitions used by the
following libraries:

- [Domain](../domain)
- [Protocol](../protocol)
- [Z21 Hardware Integration](../z21)
