# Starmap Map

Angular library providing interactive two-dimensional
SVG visualization of star maps.

## Development

```bash
npx nx test starmap-map
npx nx lint starmap-map
npx nx typecheck starmap-map
```

## Public API

Import from `@application-platform/starmap-map`.

| Component          | Purpose                           |
| ------------------ | --------------------------------- |
| `StarmapComponent` | Interactive SVG map visualization |

### Component Methods

| Method            | Purpose                                |
| ----------------- | -------------------------------------- |
| `fitToViewport()` | Fit the map to the available viewport  |
| `exportSvg()`     | Export the rendered map as an SVG file |

## Dependencies

- [Data Access](../data-access) – active map and system selection.
- [Shared Angular](../../shared/angular) – shared Angular utilities.

## Features

- SVG-based map rendering.
- Zooming and panning.
- Mouse and keyboard-based system selection.
- Star system details.
- SVG export.

## Internationalization

Translation scope: `starmap-map`.

Maintain translations in `src/textmodules`.
Generated translation assets are located in `src/assets/i18n`.
