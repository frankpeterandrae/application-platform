# Shared Angular

Shared Angular infrastructure providing application configuration,
logging, internationalization, file operations and browser services.

Visual components and application themes are provided by
[UI Theme](../ui-theme).

## Development

```bash
npx nx test shared-angular
npx nx lint shared-angular
npx nx typecheck shared-angular
```

## Public API

Import from `@application-platform/shared-angular`.

### Application Infrastructure

| Export                 | Purpose                             |
| ---------------------- | ----------------------------------- |
| `BaseComponent`        | Common Angular component base class |
| `AppEnvironment`       | Application environment model       |
| `APP_ENVIRONMENT`      | Environment injection token         |
| `EnvGuard`             | Environment-dependent route access  |
| `NetworkStatusService` | Browser network status              |

### Feature toggles

Provide a `FEATURE_TOGGLES` value of type `FeatureToggles` in the application.
`FeatureToggleService.isEnabled()` returns `false` for unconfigured features,
including when no value is provided.

### Logging

| Export          | Purpose                        |
| --------------- | ------------------------------ |
| `Logger`        | Application logging            |
| `LogLevel`      | Supported logging levels       |
| `LogOutput`     | Logging output contract        |
| `LOGGER_SOURCE` | Logging source injection token |

### File Operations

| Export                          | Purpose                          |
| ------------------------------- | -------------------------------- |
| `BrowserFileService`            | Browser file operations          |
| `BrowserFilePersistenceService` | Browser-based file persistence   |
| `FilePersistence`               | File persistence abstraction     |
| `FileOpenOptions`               | File selection options           |
| `FileSaveOptions`               | File saving options              |
| `FILE_PERSISTENCE`              | File persistence injection token |

### Internationalization

| Export                     | Purpose                        |
| -------------------------- | ------------------------------ |
| `ScopedTranslationService` | Language management            |
| `TranslocoHttpLoader`      | HTTP-based translation loading |
| `Scopes`                   | Available translation scopes   |

Use `createTranslocoConfig(production)` for German and English translations.
German is the default language.

## Dependencies

- [Interfaces](../interfaces) – shared translation contracts.
- Transloco – internationalization.

## Translation Assets

Root translation catalogs are loaded from
`assets/i18n/<language>.json`.

Scoped translation catalogs are loaded from
`assets/<scope>/<language>.json`.

Asset URLs are resolved relative to the document base URI.

## Related Libraries

- [UI Theme](../ui-theme)
- [Testing](../testing)
