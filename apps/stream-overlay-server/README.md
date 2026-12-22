# Stream Overlay Server

NestJS backend for streaming overlays, paint management, NFC-based paint
selection and Twitch integration.

## Development

```bash
npx nx serve stream-overlay-server
npx nx build stream-overlay-server
npx nx test stream-overlay-server
```

The server uses port `3000` by default.

## Architecture

- [Paint Data Access](../../libs/stream-overlay/paint-data-access) – paint persistence and database schema.
- [Paint Protocol](../../libs/stream-overlay/paint-protocol) – shared messages and data structures.
- [Stream Overlay UI](../stream-overlay-ui) – dashboard and OBS overlays.

The server provides REST endpoints and WebSocket communication.

## Configuration

- `PORT` – server port, defaults to `3000`.
- `DB_PATH` – SQLite database path, defaults to `../databases/stream-overlay.db`.

The database is prepared automatically before the server starts.

## Documentation

- [Database and Snapshots](docs/database.md)
- [Twitch Integration](docs/twitch.md)
- [NFC Paint Selection](docs/nfc.md)
