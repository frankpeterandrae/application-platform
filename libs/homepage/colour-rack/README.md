# Colour Rack

Angular feature library for displaying and searching the
Two Thin Coats paint collection in physical rack order.

## Development

```bash
npx nx test homepage-colour-rack
npx nx lint homepage-colour-rack
npx nx typecheck homepage-colour-rack
```

The feature is available at `/paint-rack` in the Homepage application.

## Public API

Import from `@application-platform/homepage-colour-rack`.

| Component                       | Purpose                                            |
| ------------------------------- | -------------------------------------------------- |
| `ColorSearchContainerComponent` | Paint search, sorting, pagination and rack display |

## Dependencies

- Paint – shared paint models and types.
- Shared Angular – shared Angular utilities.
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

The snapshots are located in `libs/stream-suite/paint-data-access/data`.

Physical rack positions are defined by the `row` and `column`
properties of each paint in the snapshot.

All paints are included in the generated catalogue.
Paints without a rack position are displayed after positioned paints
when sorting by rack position.

Comparison names are sorted by brand (GW, VGC, AP), followed by remaining names in alphabetical order.

## Asset Generation

```bash
npx nx run homepage-colour-rack:export-assets
npx nx run homepage-colour-rack:verify-assets
```

The export generates `src/assets/colors.json`.

Commit the generated asset together with changes to its source data.

The verification target checks whether the generated asset matches the current source data without modifying any files.

At runtime, the application loads the generated catalogue from assets/colour-rack/colors.json. No running backend is required.

## Internationalization

Translation scope: `colour-rack`.

Maintain translations in `src/textmodules`.

Generated translation assets are located in `src/assets/i18n`.
