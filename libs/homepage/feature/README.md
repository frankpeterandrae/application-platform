# Homepage Feature

Angular feature library providing the main content pages
for the Homepage application.

## Development

```bash
npx nx test homepage-feature
npx nx lint homepage-feature
npx nx typecheck homepage-feature
```

## Public API

Import from `@application-platform/homepage-feature.`

| Component                                                     | Purpose                           |
| ------------------------------------------------------------- | --------------------------------- |
| `HomeComponent`                                               | Homepage content and SEO metadata |
| `ImpressumComponent`                                          | Legal notice                      |
| `Error404Component`                                           | Page not found                    |
| The components are loaded lazily by the Homepage application. |

## Dependencies

- Shared Angular – shared Angular utilities.
- UI Theme – shared UI components and icons.

## Configuration

The legal notice is loaded from /impressum.json at runtime.

The configuration is validated before its content is displayed.

See the Homepage documentation
for local configuration and deployment instructions.

## Internationalization

Translation scope: `homepage-feature`.

Maintain translations in `src/textmodules`.

Generated translation assets are located in `src/assets/i18n`.
