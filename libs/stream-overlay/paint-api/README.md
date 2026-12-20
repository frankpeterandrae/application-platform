# Paint API

Angular HTTP client for managing paints and paint brands
through the Stream Overlay Server.

## Development

```bash
npx nx test stream-overlay-paint-api
npx nx lint stream-overlay-paint-api
npx nx typecheck stream-overlay-paint-api
```

## Public API

Import from `@application-platform/stream-overlay-paint-api`.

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
Stream Overlay Server.

## Documentation

- [Stream Overlay Server](../../../apps/stream-overlay-server)
- [Database and Snapshots](../../../apps/stream-overlay-server/docs/database.md)
