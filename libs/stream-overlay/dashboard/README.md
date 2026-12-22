# Stream Overlay Dashboard

Angular feature library providing the dashboard for managing
stream content, paint selection and configuration.

## Development

```bash
npx nx test stream-overlay-dashboard
npx nx lint stream-overlay-dashboard
npx nx typecheck stream-overlay-dashboard
```

## Public API

Import from `@application-platform/stream-overlay-dashboard`.

| Export               | Purpose                       |
| -------------------- | ----------------------------- |
| `DashboardComponent` | Dashboard overview            |
| `dashboardRoutes`    | Dashboard route configuration |

## Routes

| Route                     | Purpose                              |
| ------------------------- | ------------------------------------ |
| `/dashboard`              | Dashboard overview                   |
| `/dashboard/paints`       | Paint selection                      |
| `/dashboard/paint-editor` | Paint management and NFC assignments |
| `/dashboard/stream-info`  | Stream information                   |
| `/dashboard/config`       | Configuration                        |

## Dependencies

- [Data Access](../data-access) – application state and backend communication.
- [Paint API](../paint-api) – paint and brand management.
- [Paint](../../shared/paint) – shared paint models.
- [Shared Angular](../../shared/angular) – shared Angular utilities.
- [UI Theme](../../shared/ui-theme) – shared UI components.

## Internationalization

Translation scope: `stream-overlay-dashboard`.

Maintain translations in `src/textmodules`.
Generated translation assets are located in `src/assets/i18n`.

## Documentation

- [Stream Overlay UI](../../../apps/stream-overlay-ui)
- [NFC Paint Selection](../../../apps/stream-overlay-server/docs/nfc.md)
