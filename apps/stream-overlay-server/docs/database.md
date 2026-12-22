# Database and Snapshots

The server uses SQLite for paint data, paint matches, NFC associations
and paint selection state.

Set `DB_PATH` to override the default path relative to the workspace root,
`../databases/stream-overlay.db`.

Snapshots are stored in
[`libs/stream-overlay/paint-data-access/data`](../../../libs/stream-overlay/paint-data-access/data).

## Initialization

Server startup automatically runs `prepare-db`.

New databases are initialized through migrations and snapshot import
within a single transaction. Existing databases only receive pending
migrations and are not overwritten by snapshots.

## Manual Import

```bash
npx nx run stream-overlay-server:migrate-db
npx nx run stream-overlay-server:import-db
```

Running `migrate-db` separately creates or updates the database schema
without importing snapshots.

> [!WARNING]
> Importing snapshots replaces existing data and clears the last paint
> selection. Missing paint match snapshots also clear existing matches.
> Stop the server and back up local changes before importing.

Failed snapshot imports are rolled back.

## Export

Snapshots can be exported manually through the Paint Editor.

Pending changes are also exported during graceful server shutdown.
After an unexpected shutdown, use manual export to synchronize the
snapshots with the current database.
