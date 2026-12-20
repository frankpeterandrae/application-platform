# Stream Deck – Yamaha TSR-700

Stream Deck plugin for controlling Yamaha TSR-700 and RX-V6A receivers
using the Yamaha Extended Control API.

## Requirements

- Windows 10 or macOS 12 or later
- Stream Deck 7.1 or later
- Compatible Yamaha receiver accessible over the local network

## Development

```bash
npx nx build streamdeck-yamaha-tsr700
npx nx test streamdeck-yamaha-tsr700
```

## Plugin Deployment

```bash
# Link the plugin for local development
npx nx run streamdeck-yamaha-tsr700:link-plugin

# Rebuild and restart the linked plugin
npx nx run streamdeck-yamaha-tsr700:deploy-plugin

# Create an installable plugin package
npx nx run streamdeck-yamaha-tsr700:pack-plugin
```

Build and package output: `dist/apps/streamdeck/yamaha-tsr700/`.

## Actions

- Power On / Standby
- All Standby
- Volume
- Mute
- Source Selection
- Scene Selection
- NetUSB Media Control
- Now Playing

## Configuration

Configure the receiver IP address in the Stream Deck Property Inspector.

The receiver address is shared across all plugin actions.
Zone-specific settings are configured individually.
