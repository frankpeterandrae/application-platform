# Starmap Data Access

State management, serialization and workspace persistence
abstractions for the Starmap application.

## Development

```bash
npx nx test starmap-data-access
npx nx lint starmap-data-access
npx nx typecheck starmap-data-access
```

## Public API

Import from `@application-platform/starmap-data-access`.

| Export               | Purpose                                       |
| -------------------- | --------------------------------------------- |
| `StarMapStore`       | Reactive map state and selection management   |
| `StarMapFile`        | Versioned file format                         |
| `StarMapFileService` | JSON serialization and deserialization        |
| `StarMapWorkspace`   | Workspace storage interface                   |
| `STAR_MAP_WORKSPACE` | Injection token for workspace implementations |

## Dependencies

- [Domain](../domain) – star map models and types.

## State Management

The store manages the active star map and selected star system.

It provides operations for creating, updating and deleting
star systems, jump links and nebulae.

Deleting a star system also removes its associated jump links.

## Persistence

Star maps are serialized using a versioned JSON file format.
The current format version is `1`.

Workspace implementations provide asynchronous loading and
saving of serialized map content.

See the [Starmap documentation](../../../apps/starmap/README.md)
for platform-specific persistence and storage behavior.
