# Starmap Domain

Shared TypeScript domain models and utilities for the Starmap application.

## Development

```bash
npx nx test starmap-domain
npx nx lint starmap-domain
npx nx typecheck starmap-domain
```

## Public API

Import from `@application-platform/starmap-domain`.

### Domain Models

- Star maps and star systems
- Stars and planets
- Jump links
- Nebulae
- Positions and map boundaries

### Utilities

| Method                   | Purpose                                 |
| ------------------------ | --------------------------------------- |
| `SpectralType.random()`  | Generate a random stellar spectral type |
| `SpectralType.isValid()` | Validate a stellar spectral type        |

## Architecture

The domain models are shared across the editor, data access
and rendering libraries.

Persistence and serialization are handled by
[Data Access](../data-access).
