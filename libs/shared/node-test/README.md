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

### Z21 Protocol Testing

| Export                            | Purpose                             |
| --------------------------------- | ----------------------------------- |
| `expectValidXor()`                | Verify an X-Bus checksum            |
| `extractAddressBytes()`           | Extract address bytes from a buffer |
| `calculateExpectedAddressBytes()` | Calculate expected address bytes    |
| `expectAddressBytes()`            | Verify encoded address bytes        |

## Dependencies

- Node.js – binary buffer operations.
- Vitest – mocking and assertions.

## Usage

Use this library exclusively in test code.

Browser-based Angular testing utilities are available in
[Shared Testing](../testing).
