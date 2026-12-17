# Storybook

Central Storybook application for the Application Platform monorepo.

Storybook provides isolated component development, interactive documentation, interaction testing and automated accessibility checks for Angular applications and libraries.

## Commands

| Command                                    | Description                          |
| ------------------------------------------ | ------------------------------------ |
| `npx nx run ui-storybook:storybook`        | Start the development server         |
| `npx nx run ui-storybook:build-storybook`  | Create a static Storybook build      |
| `npx nx run ui-storybook:static-storybook` | Serve the static build               |
| `npx nx run ui-storybook:test-storybook`   | Run browser-based story tests        |
| `npx nx run ui-storybook:typecheck`        | Type-check stories and configuration |
| `npx nx run ui-storybook:lint`             | Run ESLint                           |

Storybook is available at `http://localhost:6006` by default.

Install Chromium before running browser-based tests locally:

```bash
npx playwright install chromium
```

## Project structure

```text
apps/ui-storybook/
├── .storybook/
│   ├── decorators/
│   ├── docs/
│   ├── main.ts
│   ├── preview.ts
│   ├── providers.ts
│   └── tsconfig.json
├── docs/
├── public/
├── project.json
├── tsconfig.json
├── tsconfig.storybook.json
└── vitest.config.mts
```

## Story conventions

Stories are located next to the components they document.

```text
example/
├── example.component.ts
├── example.component.html
├── example.component.scss
├── example.component.spec.ts
├── example.stories.ts
└── example.mdx
```

- Use `*.stories.ts` for component stories.
- Use `*.mdx` for extended Storybook documentation.
- Keep component-specific documentation within the owning project.
- Place general Storybook documentation in `apps/ui-storybook/docs`.
- Use Component Story Format with typed `Meta` and `StoryObj`.
- Use meaningful story names that describe component states or use cases.
- Prefer args and controls over unnecessary custom rendering functions.
- Do not modify production components solely to support Storybook.
- Do not register new stories manually in the central Storybook configuration.

## Story hierarchy

Use a consistent hierarchy based on the owning application or library and the component's purpose.

Examples:

- `Shared UI/Actions/Button`
- `Shared UI/Controls/Select`
- `Shared UI/Feedback/Notification`
- `Homepage/Colour Rack`
- `Z21/Locomotive Control`
- `Stream Overlay/Dashboard`
- `Starmap/Editor`

The `Internal` category is reserved for infrastructure and development diagnostics.

## Story example

```typescript
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { ButtonComponent } from './button.component';

const meta: Meta<ButtonComponent> = {
	title: 'Shared UI/Actions/Button',
	component: ButtonComponent,
	args: {
		buttonText: 'Example',
		buttonClick: fn()
	}
};

export default meta;

type Story = StoryObj<ButtonComponent>;

export const Default: Story = {
	play: async ({ canvas, userEvent, args }) => {
		const button = canvas.getByRole('button', {
			name: 'Example'
		});

		await userEvent.click(button);

		await expect(args.buttonClick).toHaveBeenCalledTimes(1);
	}
};
```

## Component documentation

Document the public component API and relevant use cases.

Depending on the component, stories should cover:

- Default state.
- Supported variants.
- Disabled and loading states.
- Empty and error states.
- User interactions.
- Accessibility-relevant behavior.
- Relevant edge cases.

Use Autodocs for API documentation and MDX for additional explanations or complex usage examples.

## Global configuration

Storybook provides common Angular providers, routing, HTTP support, SVG loading and Transloco configuration.

Use the global configuration whenever possible. Add story-specific providers only when a component requires additional dependencies.

Avoid connections to production services. Use deterministic mock data and isolated service implementations.

## Themes

The following application themes are available through the toolbar:

| Application    | Theme             |
| -------------- | ----------------- |
| Homepage       | Slate & Teal      |
| Z21            | Carbon & Crimson  |
| Stream Overlay | Carbon & Violet   |
| Starmap        | Graphite & Copper |

The application theme and color scheme can be selected independently.

Supported color schemes:

- System
- Light
- Dark

Stories should work with all supported themes and color schemes unless a documented application-specific restriction applies.

Do not duplicate theme definitions or hardcode application theme colors in stories.

## Internationalization

The **Application language** toolbar starts in English and switches rendered examples between English and German without a reload. The Language Toggle changes Transloco inside its own canvas. It leaves the toolbar and sibling examples alone. Use its Default story for toolbar checks. The fixed-language examples demonstrate specific starting states.

Keep story names, API documentation, control descriptions, snippets and interaction steps in English. Use the owning library's scope for production copy. Add example-only text to both **apps/ui-storybook/public/assets/storybook/en.json** and **de.json** under matching keys. Reuse common actions and form captions before adding a component group. The language decorator preloads both catalogs via the existing loader and asset discovery.

Keep `public/assets/i18n/en.json` and `public/assets/i18n/de.json` in the Storybook app even when all example text lives in scopes. The decorator also loads both root catalogs. A missing root file can cause a `TranslationLoadError` before any story renders. After restoring missing assets, restart the development server if it still serves an outdated asset snapshot.

- For fixed copy, use `translateSignal('storybook.common.save')` in the host.
- For editable UI theme examples, call `storyText('input')` in a host field and bind `[label]="text(label())"`. Exact English catalog values act as defaults. Other values pass through unchanged. Keep defaults unique within the applicable groups. Direct component stories can use StoryTextPipe in their render template.
- Translate display fields only. Preserve IDs, values, callbacks and object references. Use computed signals for option labels and notifications that remain open during a switch.
- Use `expectedText(globals)` for language-dependent assertions and await changes with findByRole or waitFor. Check both languages, narrow layouts, accessible names and every application theme.

## Assets

Assets are discovered automatically based on the Nx project graph.

Libraries declare their assets in `project.json`:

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

The discovery process supports glob patterns, ignore patterns, transitive project dependencies, duplicate mappings and collision detection.

Asset destination paths must remain consistent with production application URLs.

Do not manually register library assets in `.storybook/main.ts`.

Restart the Storybook development server after changes to asset declarations or source assets when necessary.

## Testing

The monorepo distinguishes between three test categories:

| Test category    | Purpose                                 |
| ---------------- | --------------------------------------- |
| Unit tests       | Component logic and services            |
| Storybook tests  | Component interaction and accessibility |
| End-to-end tests | Application-wide workflows              |

Storybook tests use Vitest Browser Mode with Playwright and Chromium.

Implement interaction tests using the story's `play` function. Prefer accessible queries such as `getByRole` over implementation-specific selectors.

Use `fn()` to mock component outputs and callbacks.

Accessibility checks are configured to fail automated story tests when violations are detected. Exceptions must be justified and documented.

Storybook tests complement existing unit tests rather than replace them.

Visual regression testing is currently outside the scope of this setup.

## Nx integration

Projects containing stories are discovered automatically by the local Storybook Nx plugin.

Changes to relevant stories, components, assets, translations and plugin configuration invalidate the Storybook cache.

Storybook stories and documentation are excluded from production build inputs.

Adding or removing stories does not require manual changes to the Nx project graph configuration.

Restart the development server when adding the first story to a previously undiscovered project.

## Continuous integration

Pull requests run Storybook checks when the Storybook project is affected.

The main branch runs the complete Storybook test suite and static build.

Interaction and accessibility tests are executed separately from unit and end-to-end tests.

SonarQube analyzes story source files, but Storybook stories and configuration files are excluded from production coverage requirements.

A failed Storybook test or build fails the corresponding CI step.

## Troubleshooting

If a story is not discovered:

- Check the `*.stories.ts` or `*.mdx` file extension.
- Check whether the file belongs to a registered Nx project.
- Restart Storybook if a new project has become relevant.
- Inspect the project graph using `npx nx graph --focus=ui-storybook`.

If an asset is missing:

- Check the owning project's asset metadata.
- Verify its destination path.
- Verify that the owning project is reachable through the Storybook project graph.
- Restart Storybook to regenerate its static assets.

If browser tests fail to start:

- Verify that Chromium is installed.
- Run the Storybook test target without the Nx cache.

```bash
npx nx run ui-storybook:test-storybook --skip-nx-cache
```

For details about the local Nx plugin, see [`tools/nx-plugins/storybook/README.md`](../../tools/nx-plugins/storybook/README.md).
