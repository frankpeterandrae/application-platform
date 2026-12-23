# Paint Data Access

Server-side SQLite persistence, repositories, migrations
and snapshot management for paint-related data.

## Development

```bash
npx nx test stream-suite-paint-data-access
npx nx lint stream-suite-paint-data-access
npx nx typecheck stream-suite-paint-data-access
```

## Public API

Import from `@application-platform/stream-suite-paint-data-access`.

### Repositories

| Repository                       | Purpose                         |
| -------------------------------- | ------------------------------- |
| `PaintRepository`                | Paint persistence and retrieval |
| `PaintBrandRepository`           | Paint brand management          |
| `PaintNfcTagRepository`          | NFC tag assignments             |
| `PaintRecentSelectionRepository` | Recently selected paints        |

### Database and Snapshots

| Export                 | Purpose                             |
| ---------------------- | ----------------------------------- |
| `PaintDatabase`        | Initialization and snapshot import  |
| `paintSnapshotConfig`  | Snapshot configuration              |
| `PaintSnapshotService` | Snapshot export and change tracking |

Create an instance with `new PaintDatabase(db, dataDir)`. Call
`prepare(migrationsDir)` on startup or `importSnapshot()` for an explicit
import. The caller owns the database connection and closes it after use.

## Dependencies

- [Data DB](../../shared/data-db) – database infrastructure and migrations.
- [Paint](../../shared/paint) – shared paint models and types.

## Persistence

The library manages SQLite persistence for paints, brands,
paint matches, NFC assignments and recent selections.

Database initialization applies pending migrations automatically.

New databases are initialized from snapshots.
Existing databases retain their current data during startup.

## Snapshots

Version-controlled snapshots are maintained in [`data`](data).

Snapshot exports are performed explicitly or during graceful
server shutdown when pending changes exist.

Manual snapshot imports replace snapshot-backed data and reset
recent selections within a transaction.

The [Colour Rack](../../homepage/colour-rack) also consumes paint
snapshots to generate its static catalogue.

## Documentation

- [Database and Snapshots](../../../apps/stream-suite/server/docs/database.md)
- [NFC Paint Selection](../../../apps/stream-suite/server/docs/nfc.md)
