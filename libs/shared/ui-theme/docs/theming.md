# Theming

The shared design system provides application-specific
color palettes, CSS custom properties and Sass utilities.

## Application Themes

Each application loads its global Sass entry point from
[`src/lib/theme/themes`](../src/lib/theme/themes).

| Application    | Sass Entry            | Palette           |
| -------------- | --------------------- | ----------------- |
| Homepage       | `homepage-theme.scss` | Slate & Teal      |
| Z21            | `z21-theme.scss`      | Carbon & Crimson  |
| Stream Overlay | `stream-overlay.scss` | Carbon & Violet   |
| Starmap        | `starmap-theme.scss`  | Graphite & Copper |

Keep palette imports inside the application theme stylesheets.

## Color Schemes

Each palette provides light and dark values for the same
CSS custom properties.

The automatic color scheme follows the browser's
`prefers-color-scheme` preference.

Use Storybook to preview components with different application
themes and color schemes.

## CSS Custom Properties

Use shared CSS custom properties for runtime theme values.

| Properties            | Purpose                          |
| --------------------- | -------------------------------- |
| `--fpa-background`    | Application background           |
| `--fpa-surface`       | Standard surfaces                |
| `--fpa-raised`        | Elevated surfaces                |
| `--fpa-text`          | Text color                       |
| `--fpa-border`        | Borders and control boundaries   |
| `--fpa-primary`       | Primary accent                   |
| `--fpa-on-accent`     | Foreground on accent backgrounds |
| `--fpa-accent-text`   | Inline accents                   |
| `--fpa-focus`         | Keyboard focus                   |
| `--fpa-info`          | Informational states             |
| `--fpa-success`       | Success states                   |
| `--fpa-warning`       | Warning states                   |
| `--fpa-danger`        | Error states                     |
| `--fpa-hover`         | Hover states                     |
| `--fpa-active`        | Active states                    |
| `--fpa-disabled`      | Disabled backgrounds             |
| `--fpa-disabled-text` | Disabled text                    |

Example:

```scss
.example {
	background-color: var(--fpa-surface);
	color: var(--fpa-text);
	border: 1px solid var(--fpa-border);

	&:hover {
		background-color: var(--fpa-hover);
	}

	&:focus-visible {
		outline: 2px solid var(--fpa-focus);
	}
}
```

## Sass Breakpoints

Use the public Sass module `ui-theme/breakpoints`
for compile-time media queries.

```scss
@use 'ui-theme/breakpoints';

@media (min-width: breakpoints.$tablet-landscape) {
	// Responsive component styles.
}
```

### Angular Configuration

Add the following directory to
`stylePreprocessorOptions.includePaths`:

```text
libs/shared/ui-theme/sass
```

### Vite Configuration

When testing components directly with Vite, add the same
directory to `css.preprocessorOptions.scss.loadPaths`.

### Nx Dependencies

Declare an implicit dependency on `shared-ui-theme` when
a project consumes only its styles and Nx cannot detect
the dependency automatically.

## Styling Guidelines

- Prefer existing utility classes.
- Keep component-specific styles minimal.
- Use shared CSS custom properties for theme colors.
- Avoid hardcoded application palette values.
- Keep light and dark mode definitions centralized.
- Reuse existing spacing and layout utilities.

Feature-specific colors, such as paint samples and OBS
graphics, remain the responsibility of their owning feature.

The OBS overlay shell must remain transparent.

## Accessibility

Run the theme tests to verify color contrast across
all supported palettes and color schemes.

```bash
npx nx test shared-ui-theme
```

The automated contrast checks cover normal text,
accent foregrounds, control boundaries and focus colors.

Reference: [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Storybook

Use the Storybook toolbar to verify components with
every supported application theme and color scheme.

See the [Story Conventions](../../../../apps/ui-storybook/docs/story-conventions.md)
for additional guidelines.
