# Starmap Editor

Angular feature library providing the editing workspace
for the Starmap application.

## Development

```bash
npx nx test starmap-editor
npx nx lint starmap-editor
npx nx typecheck starmap-editor
```

## Public API

Import from `@application-platform/starmap-editor`.

| Component                | Purpose                                            |
| ------------------------ | -------------------------------------------------- |
| `StarmapEditorComponent` | Main editing workspace                             |
| `StarMapFileName`        | Generate normalized JSON and SVG export file names |

## Dependencies

- [Domain](../domain) – domain models and utilities.
- [Data Access](../data-access) – state management and serialization.
- [Map](../map) – 2D visualization.
- [3D Renderer](../renderer-3d) – 3D visualization.
- [Config](../../shared/config) – feature toggles.
- [Shared Angular](../../shared/angular) – file persistence and utilities.
- [UI Theme](../../shared/ui-theme) – shared UI components.

## Features

- Star system and nebula management.
- Object selection and editing.
- JSON file import and export.
- Switching between 2D and 3D visualization.
- Fitting the map to the available viewport.

## Configuration

The `starmap.renderer3d` feature toggle controls the
availability of the 3D visualization.

## Internationalization

Translation scope: `starmap-editor`.

Maintain translations in `src/textmodules`.
Generated translation assets are located in `src/assets/i18n`.
