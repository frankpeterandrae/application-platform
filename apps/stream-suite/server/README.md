# Stream Suite Server

NestJS backend for streaming overlays, paint management, NFC-based paint
selection and Twitch integration.

## Development

```bash
npx nx serve stream-server
npx nx build stream-server
npx nx test stream-server
```

The server uses port `3000` by default.

## Architecture

- [Paint Data Access](../../../libs/stream-suite/paint-data-access) – paint persistence and database schema.
- [Stream Suite Protocol](../../../libs/stream-suite/protocol) – shared messages and data structures.
- [Stream Suite UI](../ui) – dashboard and OBS overlays.

The server provides REST endpoints and WebSocket communication.

## Configuration

- `PORT` – server port, defaults to `3000`.
- `DB_PATH` – SQLite database path, defaults to `../databases/stream-suite.db`.

The database is prepared automatically before the server starts.

## Documentation

- [Database and Snapshots](docs/database.md)
- [Twitch Integration](docs/twitch.md)
- [NFC Paint Selection](docs/nfc.md)
