# Shared Data DB

Reusable SQLite infrastructure for database connections,
transactions, schema migrations and JSON snapshots.

## Development

```bash
npx nx build shared-data-db
npx nx test shared-data-db
npx nx lint shared-data-db
npx nx typecheck shared-data-db
```

Build output: `dist/libs/shared/shared-data-db/`.

## Public API

Import from `@application-platform/shared-data-db`.

### Database

| Export                         | Purpose                                 |
| ------------------------------ | --------------------------------------- |
| `Db`                           | SQLite database connection type         |
| `SqliteDatabase.open()`        | Open and configure a database           |
| `SqliteDatabase.transaction()` | Execute operations within a transaction |
| `DatabaseMigrations.run()`     | Apply pending SQL migrations            |

### Snapshots

| Export                         | Purpose                               |
| ------------------------------ | ------------------------------------- |
| `DatabaseSnapshotExport.run()` | Export database content to JSON       |
| `DatabaseSnapshotImport.run()` | Import database content from JSON     |
| `DatabaseSnapshotConfig`       | Snapshot configuration                |
| `DatabaseSnapshotTableConfig`  | Table-specific snapshot configuration |
| `DatabaseSnapshotRow`          | Generic snapshot row                  |

## Dependencies

- Node.js – file system and path operations.
- `better-sqlite3` – SQLite database access.

## Database Configuration

Database connections are initialized with the following settings:

- Write-ahead logging (WAL).
- Normal synchronous mode.
- Foreign key enforcement.

Required parent directories are created automatically.

## Migrations

SQL migrations use the naming convention `NNN_description.sql`.

Use zero-padded numeric prefixes to preserve execution order.

Applied migrations are tracked using namespace-prefixed
migration identifiers.

## Snapshots

Snapshot configuration supports:

- Table prefixes.
- Table-specific import and export settings.
- Grouping and ordering.
- Conditional cleanup of missing snapshot data.

The consuming library defines the database schema,
migration files and snapshot configuration.

## Related Libraries

- [Paint Data Access](../../stream-overlay/paint-data-access)
