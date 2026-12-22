# Paint Selector

Platform-independent navigation and selection logic for a
fixed 8 × 4 paint selection grid.

The library is used by the Stream Deck Paint Selector plugin.

## Development

```bash
npx nx test stream-suite-paint-selector
npx nx lint stream-suite-paint-selector
npx nx typecheck stream-suite-paint-selector
```

## Public API

Import from `@application-platform/stream-suite-paint-selector`.

| Export                | Purpose                        |
| --------------------- | ------------------------------ |
| `PaintSelector`       | Navigation and selection logic |
| `PaintSelectorConfig` | Initial selector configuration |
| `PaintSelectorAction` | Result of a button press       |
| `PaintSelectorButton` | Button representation          |
| `PaintSelectorSlot`   | Grid slot representation       |
| `PaintSelectorView`   | Current navigation view        |

Grid dimensions, slot positions and selection limits are
provided through exported constants.

## Dependencies

- [Paint](../../shared/paint) – paint models, brands and color groups.

## Navigation

The selector manages a fixed grid of 32 buttons.

- Home view with brands and recent selections.
- Brand-specific navigation.
- Paint filtering and pagination.
- Home, back, clear and next actions.
- Up to eight recent paint selections.

## Integration

Initialize `PaintSelector` with the available paints,
brands and optional recent paint IDs.

Read `slots` to render the current grid and call `press(index)`
to process a button interaction.

| Action           | Purpose                             |
| ---------------- | ----------------------------------- |
| `none`           | No external action required         |
| `paint-selected` | Select the returned paint           |
| `clear`          | Clear the current selection         |
| `home`           | Request navigation to the home view |

The consuming application handles rendering, device interaction
and backend communication.

## Documentation

- [Stream Deck Paint Selector](../../../apps/streamdeck/paint-selector-plugin)
