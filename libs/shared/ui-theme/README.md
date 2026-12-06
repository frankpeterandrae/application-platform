# shared-ui-theme

Component styles can use the public Sass module `ui-theme/breakpoints` for
compile-time media queries.

```scss
@use 'ui-theme/breakpoints';

@media (min-width: breakpoints.$tablet-landscape) {
	// Responsive component styles.
}
```

Add `libs/shared/ui-theme/sass` to the Angular build's
`stylePreprocessorOptions.includePaths` and to Vite's
`css.preprocessorOptions.scss.loadPaths` when testing components with Vite
directly. Angular unit tests inherit the build's include paths. Declare an Nx
`implicitDependencies` entry for `shared-ui-theme` when a project consumes
only its styles and Nx has no existing dependency on the library.

Use the CSS custom properties below for runtime theme values. Keep palette
imports inside the application theme stylesheets.

Each application loads one global Sass entry from `src/lib/theme/themes`. The
Demo App loads the same entries as non-injected bundles and switches the active
stylesheet to preview Homepage, Z21, Stream-App and Starmap.

| Application | Sass entry            | Palette           |
| ----------- | --------------------- | ----------------- |
| Homepage    | `homepage-theme.scss` | Slate & Teal      |
| Z21         | `z21-theme.scss`      | Carbon & Crimson  |
| Stream-App  | `stream-overlay.scss` | Carbon & Violet   |
| Starmap     | `starmap-theme.scss`  | Graphite & Copper |

Each palette supplies light and dark values for the same tokens. The browser
uses light by default and switches to dark when `prefers-color-scheme: dark`
matches. On `localhost`, `127.0.0.1` or `[::1]`, the **Farbmodus** control is
available in the Demo App, the Homepage header, the Starmap toolbar and the
Stream-App dashboard. Choose **System** to restore automatic switching.
The selected mode applies to the current document and persists when navigating
within the app. A page reload restores **System**.

| Tokens                                                                 | Use                                             |
| ---------------------------------------------------------------------- | ----------------------------------------------- |
| `--fpa-background`, `--fpa-surface`, `--fpa-raised`                    | Page, navigation and elevated surfaces          |
| `--fpa-text`, `--fpa-border`                                           | Body text and visible control boundaries        |
| `--fpa-primary`, `--fpa-on-accent`                                     | Accent fills and their foreground text          |
| `--fpa-accent-text`, `--fpa-focus`                                     | Inline accents and keyboard focus               |
| `--fpa-info`, `--fpa-success`, `--fpa-warning`, `--fpa-danger`         | Shared status colours with mode-specific values |
| `--fpa-hover`, `--fpa-active`, `--fpa-disabled`, `--fpa-disabled-text` | Interaction states on neutral controls          |

Use the CSS custom properties in component styles so a stylesheet switch or
appearance change also updates already-rendered components. Use `fpa-surface`
and `fpa-raised` for neutral surfaces with matching text. Existing colour and
themed border utility classes also resolve through the CSS custom properties.

The Stream-App dashboard owns its page background. The overlay shell stays
transparent so OBS can composite every widget over its scene. Paint values and
the colours used by the OBS graphics belong to their respective features.

Run `npm exec nx test shared-ui-theme` to validate text, accent foregrounds,
control borders and focus colours for all four palettes in both modes. The
contrast checks use the WCAG thresholds of 4.5:1 for normal text and 3:1 for
relevant control boundaries. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

The Dropdown Select redesign is follow-up work. Its integration with the demo
needs to preserve the four palette values and selection of a single stylesheet.
