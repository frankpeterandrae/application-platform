# Story Conventions

## Structure

- Place `*.stories.ts` and component-specific MDX documentation next
  to the corresponding component.
- Use typed `Meta` and `StoryObj` with Component Story Format.
- Group stories by the owning application or library and component purpose.
- Use meaningful story names, args and controls.
- Use Autodocs for API documentation and MDX for additional explanations.
- Do not modify production components solely to support Storybook.

Cover relevant component states, variants, interactions, accessibility
and edge cases.

## Configuration

Reuse global providers for routing, HTTP, SVG loading and Transloco.

Use deterministic mock data and isolated service implementations.
Avoid connections to production services.

## Themes

| Application    | Theme             |
| -------------- | ----------------- |
| Homepage       | Slate & Teal      |
| Z21            | Carbon & Crimson  |
| Stream Overlay | Carbon & Violet   |
| Starmap        | Graphite & Copper |

Stories should support all application themes and color schemes
(System, Light and Dark), unless explicitly documented otherwise.

Do not duplicate theme definitions or hardcode application theme colors.

## Internationalization

- Keep story names, API documentation, controls and interaction steps
  in English.
- Use the owning library's translation scope for production text.
- Store example-only translations in `public/assets/storybook/en.json`
  and `public/assets/storybook/de.json`.
- Preserve the root catalogs in `public/assets/i18n/`.
- Use `translateSignal` for fixed text and `storyText` for editable examples.
- Translate display values only. Preserve IDs, values and callbacks.
- Use `expectedText(globals)` for language-dependent assertions.

Stories should work with both supported application languages.

## Assets

Library assets are discovered automatically through the Nx project graph.

Declare assets in the owning project's `project.json`:

```json
{
	"metadata": {
		"assets": [
			{
				"glob": "**/*",
				"input": "{projectRoot}/src/assets",
				"output": "assets/example"
			}
		]
	}
}
```

Keep asset destinations consistent with production URLs.
Do not register stories or library assets manually.

## Testing

Storybook tests use Vitest Browser Mode with Playwright and Chromium.

- Use the story's `play` function for interaction tests.
- Prefer accessible queries such as `getByRole`.
- Use `fn()` to mock outputs and callbacks.
- Document and justify accessibility exceptions.

Storybook tests complement unit and end-to-end tests.
Visual regression testing is currently not configured.

## Troubleshooting

If stories or assets are missing, verify their Nx project registration,
asset metadata and project dependencies.

Restart Storybook when adding new projects or changing asset declarations.

```bash
npx nx graph --focus=ui-storybook
npx nx run ui-storybook:test-storybook --skip-nx-cache
```

For details about automatic discovery, assets and caching, see the
[Storybook Nx Plugin](../../../tools/nx-plugins/storybook/README.md).
