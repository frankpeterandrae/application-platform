# Paint API

Angular HTTP client for managing paints and paint brands
through the Stream Suite Server.

## Development

```bash
npx nx test stream-suite-paint-api
npx nx lint stream-suite-paint-api
npx nx typecheck stream-suite-paint-api
```

## Public API

Import from `@application-platform/stream-suite-paint-api`.

| Service           | Purpose                                   |
| ----------------- | ----------------------------------------- |
| `PaintApiService` | HTTP access to paint management endpoints |

## Operations

### Paints

- Retrieve all paints or filter by brand.
- Create, update and delete paints.
- Retrieve recently selected paint IDs.

### Brands

- Retrieve available paint brands.
- Create, update and delete brands.

### Snapshots

- Trigger a server-side export of persistent paint data.

## Dependencies

- [Paint](../../shared/paint) – shared paint models and types.

## Configuration

The service uses relative API URLs and Angular's `HttpClient`.

The consuming application must provide HTTP access to the
Stream Suite Server.

## Documentation

- [Stream Suite Server](../../../apps/stream-suite/server)
- [Database and Snapshots](../../../apps/stream-suite/server/docs/database.md)
