# Stream Overlay

Angular feature library providing independent browser source
widgets for OBS Studio.

## Development

```bash
npx nx test stream-suite-overlay
npx nx lint stream-suite-overlay
npx nx typecheck stream-suite-overlay
npx nx e2e stream-ui-e2e
```

## Public API

Import from `@application-platform/stream-suite-overlay`.

| Export          | Purpose                            |
| --------------- | ---------------------------------- |
| `overlayRoutes` | Overlay widget route configuration |

## Widgets

| Widget        | Purpose                   |
| ------------- | ------------------------- |
| Stream Header | Stream title and subtitle |
| Current Paint | Currently selected paint  |
| Webcam Frame  | Decorative webcam frame   |
| Scene Frame   | Decorative scene frame    |

Each widget is loaded independently and provides a transparent
background suitable for OBS browser sources.

Live widgets synchronize their state with the backend.
Static frames do not require a WebSocket connection.

## Dependencies

- [Data Access](../data-access) – live stream and paint state.

## Internationalization

Translation scope: `stream-suite-overlay`.

Maintain translations in `src/textmodules`.
Generated translation assets are located in `src/assets/i18n`.

## Documentation

- [OBS Configuration](docs/obs.md)
- [Stream Suite UI](../../../apps/stream-suite/ui)
