# Colour Rack

Angular feature library for displaying and searching the
Two Thin Coats paint collection in physical rack order.

## Development

```bash
npx nx test colour-rack
npx nx lint colour-rack
npx nx typecheck colour-rack
```

The feature is available at `/paint-rack` in the Homepage application.

## Public API

Import from `@application-platform/colour-rack`.

| Component                       | Purpose                                            |
| ------------------------------- | -------------------------------------------------- |
| `ColorSearchContainerComponent` | Paint search, sorting, pagination and rack display |

## Dependencies

- Paint – shared paint models and types.
- Shared UI – shared Angular utilities.
- UI Theme – UI components and paint swatches.
- Paint Data Access – source data for asset generation.

## Features

- Search by paint name, comparison name, SKU or barcode.
- Physical rack order and alphabetical sorting.
- Responsive grid with 48 paints per page.
- Paint details including the physical rack position.

## Data Sources

The paint catalogue is generated from the snapshots maintained
by the Paint Data Access library:

- `paint/two-thin-coats.json`
- `paint_match.json`

The snapshots are located in `libs/stream-overlay/paint-data-access/data`.

The physical rack layout is maintained in `tools/rack-layout.json`.

The SKU order defines the physical rack positions, with twelve slots per row.

Only paints included in the layout appear in the generated catalogue.

Comparison names are sorted by brand (GW, VGC, AP), followed by remaining names in alphabetical order.

## Asset Generation

```bash
npx nx run colour-rack:export-assets
npx nx run colour-rack:verify-assets
```

The export generates `src/assets/colors.json`.

Commit the generated asset together with changes to its source data or rack layout.

The verification target checks whether the generated asset matches the current source data without modifying any files.

At runtime, the application loads the generated catalogue from assets/colour-rack/colors.json. No running backend is required.

## Internationalization

Translation scope: `colour-rack`.

Maintain translations in `src/textmodules`.

Generated translation assets are located in `src/assets/i18n`.

## Aufgefallene Abweichungen

Bei der Prüfung sind mir zwei Dinge aufgefallen, die unabhängig von der README-Überarbeitung betrachtet werden sollten:

- Das `project.json` von `colour-rack` enthält noch den Tag `scope:demo`.
- Die bisherige README behauptet, dass `verify-assets` in der CI ausgeführt wird. Im aktuellen wiederverwendbaren CI-Workflow ist dafür jedoch kein entsprechender Aufruf vorhanden.

Letzteres sollten wir gegebenenfalls wieder in die CI aufnehmen, damit veraltete Farbkataloge nicht unbemerkt integriert werden.

Ich habe beide Vorschläge anhand des aktuellen Branches erstellt, aber keine Dateien im Repository verändert und keine Tests ausgeführt.
