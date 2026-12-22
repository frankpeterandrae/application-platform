# Shared Paint

Platform-independent domain models and utilities for miniature
paints, paint brands, color groups, paint matches and NFC tags.

## Development

```bash
npx nx test shared-paint
npx nx lint shared-paint
npx nx typecheck shared-paint
```

## Public API

Import from `@application-platform/shared-paint`.

### Models

| Export                      | Purpose                           |
| --------------------------- | --------------------------------- |
| `Paint`                     | Complete paint representation     |
| `PaintId`                   | Unique paint identifier           |
| `PaintDefinition`           | Paint definition                  |
| `PaintSourceDefinition`     | Source data for paint collections |
| `PaintCollection`           | Typed collection of paints        |
| `PaintBrandDefinition`      | Paint brand metadata              |
| `PaintColorGroup`           | Supported color groups            |
| `PaintColorGroupDefinition` | Color group metadata              |
| `PaintMatch`                | Paint comparison model            |
| `PaintMatchDefinition`      | Paint comparison definition       |
| `PaintNfcTag`               | NFC tag assignment                |
| `PaintNfcTagUpdate`         | NFC assignment update             |
| `HexColor`                  | Hexadecimal color representation  |

### Utilities

| Export                         | Purpose                                    |
| ------------------------------ | ------------------------------------------ |
| `PaintCatalog.definePaints()`  | Create typed paint collections             |
| `PaintCatalog.defineMatches()` | Define paint comparisons                   |
| `NfcUid.normalize()`           | Normalize and validate NFC tag identifiers |
| `paintColorGroups`             | Available color group definitions          |

## Paint Identifiers

Paint identifiers follow the format `<brand>:<sku>`.

The `PaintCatalog.definePaints()` utility derives the identifier from the brand and SKU automatically.

## NFC Identifiers

NFC UIDs are normalized to uppercase hexadecimal strings.

Whitespace, colons and hyphens are removed.

Supported UID lengths are 4, 7 and 10 bytes.
Invalid identifiers cause a `TypeError`.

## Related Libraries

- [Colour Rack](../../homepage/colour-rack)
- [Paint API](../../stream-overlay/paint-api)
- [Paint Data Access](../../stream-overlay/paint-data-access)
- [Paint Selector](../../stream-overlay/paint-selector)
- [UI Theme](../ui-theme)
