# Z21 Server

Node.js backend for controlling a Roco Z21 model railway command station.

The server communicates with the Z21 via UDP and provides a WebSocket
interface for connected clients.

## Development

```bash
npx nx serve z21-server
npx nx build z21-server
npx nx test z21-server
npx nx e2e z21-server-e2e
```

## Architecture

- [Domain](../../libs/z21-suite/domain) – domain models and application state.
- [Protocol](../../libs/z21-suite/protocol) – client-server communication protocol.
- [Z21](../../libs/z21-suite/integration) – Z21 protocol and UDP communication.
- [Server Utils](../../libs/z21-suite/server-utils) – HTTP and WebSocket infrastructure.
- [Shared](../../libs/z21-suite/shared) – shared configuration and types.

## Configuration

The server loads `config.json` from its working directory.
Alternatively, set `Z21_CONFIG` to a custom configuration file path.

Example:

```json
{
	"httpPort": 8080,
	"z21": {
		"host": "192.168.0.111",
		"udpPort": 21105
	},
	"safety": {
		"stopAllOnClientDisconnect": true
	}
}
```

Adjust the Z21 IP address to match your local network configuration.

## Packaging

```bash
npm run package:z21
```

The command builds both the UI and server and assembles them in `release/`.

An optional `apps/z21-server/config.json` is copied into the package.

The [Package Z21 workflow](../../.github/workflows/package-z21.yml)
can assemble a package from independently versioned UI and server tags.
