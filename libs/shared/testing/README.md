# Shared Testing

Shared Angular testing infrastructure providing TestBed setup,
translation mocks and reusable testing utilities.

## Development

```bash
npx nx lint shared-testing
npx nx typecheck shared-testing
```

## Public API

Import from `@application-platform/shared-testing`.

### Test Setup

| Export                        | Purpose                                         |
| ----------------------------- | ----------------------------------------------- |
| `sharedSetupTestingModule()`  | Configure and compile an Angular testing module |
| `setupTestingModule()`        | Convenience wrapper for shared test setup       |
| `SharedTestingModuleMetadata` | Extended Angular testing configuration          |

### Mocking

| Export                          | Purpose                         |
| ------------------------------- | ------------------------------- |
| `createMock()`                  | Create typed mocks              |
| `Mocked`                        | Mocked object type              |
| `MockFn`                        | Generic mock function type      |
| `MockedLanguageToggleComponent` | Language toggle component mock  |
| `MockScopedTranslationService`  | Translation service mock        |
| `ScopedTranslationServiceMock`  | Scoped translation service mock |
| `TranslateSignalMock`           | Translation signal mock         |

## Analog Test Environment

The additional entry point `@application-platform/shared-testing/analog`
initializes the Angular browser testing environment.

Import it from the project's test setup file.

```typescript
import '@application-platform/shared-testing/analog';
```

## Test Configuration

The shared testing module provides support for:

- Angular TestBed configuration.
- HTTP testing.
- Transloco testing.
- Custom translation catalogs.
- Provider overrides, including component-level providers.

The default test language is English.

## Dependencies

- [Interfaces](../interfaces) – shared translation contracts.
- Angular testing utilities.
- Transloco testing utilities.

## Usage

Use this library exclusively in test code.

Node.js testing utilities are available in
[Shared Node Test](../shared-node-test).
