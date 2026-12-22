# Z21 Hardware Integration

Node.js integration library for communication with Roco Z21
command stations using the Z21 LAN protocol over UDP.

## Development

```bash
npx nx test z21-suite-integration
npx nx lint z21-suite-integration
npx nx typecheck z21-suite-integration
```

## Public API

Import from `@application-platform/z21-suite-integration`.

### Transport

| Export           | Purpose                            |
| ---------------- | ---------------------------------- |
| `Z21Udp`         | UDP transport and socket lifecycle |
| `Z21UdpDatagram` | Received UDP datagram              |
| `Z21UdpFrom`     | Datagram sender information        |

### Protocol Processing

| Export                  | Purpose                                |
| ----------------------- | -------------------------------------- |
| `Z21Codec`              | Datagram parsing and protocol encoding |
| `Z21Dataset`            | Individual Z21 dataset                 |
| `Z21DatasetEventMapper` | Dataset-to-event conversion            |
| `LanXDecoder`           | LAN X message decoding                 |
| `LanXCommandResolver`   | LAN X command resolution               |
| `SystemInfoDecoder`     | Command station information decoding   |
| `SystemStateDecoder`    | System state and track flag decoding   |

### Command Handling

| Export               | Purpose                               |
| -------------------- | ------------------------------------- |
| `Z21CommandService`  | Command encoding and transmission     |
| `LocoEncoder`        | Locomotive commands                   |
| `TurnoutEncoder`     | Turnout commands                      |
| `ProgrammingEncoder` | CV programming commands               |
| `SystemEncoder`      | System commands                       |
| `TurnoutOptions`     | Turnout queue and pulse configuration |

Protocol constants, broadcast flags and bit masks are also exported.

## Dependencies

- [Shared](../shared) – common types, events and logging.
- Node.js – UDP communication.

## Architecture

### Outgoing Commands

```text
Z21CommandService
        |
        v
Command Encoder
        |
        v
Z21 LAN Frame
        |
        v
Z21Udp
        |
        v
Command Station
```

### Incoming Messages

```text
Command Station
        |
        v
Z21Udp
        |
        v
Z21Codec
        |
        v
Z21DatasetEventMapper
        |
        v
Decoded Events
```

## Supported Operations

### Locomotives

- Speed and direction control.
- Function control.
- Emergency stop.
- Locomotive information requests.

### Turnouts

- Turnout switching.
- Turnout information requests.
- Configurable switching pulses.

### System

- Track power control.
- Emergency stop.
- Command station status.
- Hardware and firmware information.
- Broadcast flag configuration.
- System state requests.
- LAN logoff.

### Programming

- CV read and write commands.
- Programming result and error decoding.

## Configuration

The consuming application provides the command station
network configuration and manages the transport lifecycle.

The default Z21 UDP port is `21105`.

## Documentation

- [Z21 Server](../../../apps/z21-server)
- [Domain](../domain)
- [Client-Server Protocol](../protocol)
