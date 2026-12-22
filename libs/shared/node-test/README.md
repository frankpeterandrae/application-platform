# Shared Node Test

Shared testing utilities for Node.js applications and libraries
using Vitest.

## Development

```bash
npx nx lint shared-node-test
npx nx typecheck shared-node-test
```

## Public API

Import from `@application-platform/shared-node-test`.

### Mocking

| Export                   | Purpose                        |
| ------------------------ | ------------------------------ |
| `DeepMocked`             | Deeply mocked TypeScript type  |
| `DeepMock()`             | Create a typed mock            |
| `clearAllMocks()`        | Clear registered mock calls    |
| `resetMocksBeforeEach()` | Register automatic mock resets |

## Dependencies

- Vitest – mocking and test lifecycle management.

## Usage

Use this library exclusively in test code.

Browser-based Angular testing utilities are available in
[Shared Testing](../testing).
