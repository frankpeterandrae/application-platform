# Shared UI Theme

Shared Angular design system providing reusable components,
directives, services, styles and application themes.

Interactive documentation is available in
[Storybook](https://frankpeterandrae.de/storybook/).

## Development

```bash
npx nx test shared-ui-theme
npx nx lint shared-ui-theme
npx nx typecheck shared-ui-theme
npx nx run shared-ui-theme:stylelint
npx nx run shared-ui-theme:watch-css
```

Start Storybook for isolated component development:

```bash
npx nx run ui-storybook:storybook
```

## Public API

Import from `@application-platform/shared-ui-theme`.

Component selector prefix: `theme-`.

### Components

| Category   | Components                                                            |
| ---------- | --------------------------------------------------------------------- |
| Actions    | Button, Button Bar                                                    |
| Controls   | Language Toggle                                                       |
| Display    | Image Loader, Paint Swatch, Status Indicator, Tree View               |
| Forms      | Checkbox Group, Dropdown Select, Input, Range Input, Select, Textarea |
| Layout     | Card, Footer, Header                                                  |
| Navigation | Pagination, Sidebar, Tabs, Top Navbar                                 |
| Overlay    | Notification Container                                                |

### Services

- `DialogHubService`
- `NotificationService`

### Dialogs

Use `DialogHubService.open()` to open dialogs with text,
Angular components or templates as content.

The service manages dialog stacking, focus restoration,
keyboard interaction and overlay cleanup.

- `DialogConfig` defines the dialog configuration.
- `DialogRef` provides programmatic control and typed results.
- `DIALOG_HUB_DATA` provides data to dynamically created components.
- `DialogConfirmStrategy` controls confirmation behavior.

See the Dialog Hub stories in Storybook for usage examples.

### Directives and Pipes

- `TooltipDirective`
- `FloatingLabelDirective`
- `OverflowDirective`
- `OverflowMeasureDirective`
- `UnwrapSignalPipe`

The complete public API is available in
[`src/index.ts`](src/index.ts).

## Dependencies

- [Shared Angular](../angular) – shared Angular infrastructure.
- [Paint](../paint) – paint models and color groups.

## Themes

| Application  | Theme             |
| ------------ | ----------------- |
| Homepage     | Slate & Teal      |
| Z21          | Carbon & Crimson  |
| Stream Suite | Carbon & Violet   |
| Starmap      | Graphite & Copper |

All application themes support light and dark color schemes.

## Internationalization

Translation key namespace: `shared-ui-theme`.

Maintain translations in `src/textmodules`.
Generated translation assets are located in `src/assets/i18n`.

## Documentation

- [Theming](docs/theming.md)
- [Storybook](../../../apps/ui-storybook)
- [Story Conventions](../../../apps/ui-storybook/docs/story-conventions.md)
