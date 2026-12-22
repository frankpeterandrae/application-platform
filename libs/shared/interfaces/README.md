# Shared Interfaces

Shared contracts and data structures used across applications
and libraries.

## Development

```bash
npx nx lint interfaces
npx nx typecheck interfaces
```

## Public API

Import from `@application-platform/interfaces`.

| Export                              | Purpose                                           |
| ----------------------------------- | ------------------------------------------------- |
| `ScopedTranslationServiceInterface` | Abstract contract for scoped translation services |
| `StreamEvent`                       | Stream state synchronization event names          |
| `StreamState`                       | Current stream title and subtitle                 |

## Stream Communication

The stream contracts define the events and data structures
used to retrieve, update and synchronize stream information.

## Related Libraries

- [Shared Angular](../angular)
- [Stream Data Access](../../stream-overlay/data-access)
