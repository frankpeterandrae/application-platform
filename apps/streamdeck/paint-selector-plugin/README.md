# Stream Deck – Paint Selector

Stream Deck plugin for selecting paints and synchronizing the selected
paint with the Stream Overlay Server.

## Requirements

- Windows 10 or later
- Stream Deck 7.1 or later
- Running [Stream Overlay Server](../../stream-overlay-server)

## Development

```bash
npx nx build paint-selector-plugin
npx nx test paint-selector-plugin
```

## Plugin Deployment

```bash
# Link the plugin for local development
npx nx run paint-selector-plugin:link-plugin

# Rebuild and restart the linked plugin
npx nx run paint-selector-plugin:deploy-plugin

# Create an installable plugin package
npx nx run paint-selector-plugin:pack-plugin
```

Build and package output: `dist/apps/streamdeck/paint-selector-plugin/`.

## Actions

- **Paint Selector** – browse and select paints.
- **Open Paint Selector** – open the bundled paint selector profile.

## Configuration

The plugin connects to the local Stream Overlay Server:

- REST: `http://localhost:3000`
- WebSocket: `ws://localhost:3000/ws`
