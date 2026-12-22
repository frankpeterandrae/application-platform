# Workspace generators

Run from the repository root. Omit options for prompts or add `--dry-run` to preview changes.

```bash
npx nx g @application-platform/workspace:typescript-library telemetry --scope=shared --type=domain --platform=agnostic
npx nx g @application-platform/workspace:angular-library locomotive --scope=z21 --type=feature --prefix=z21 --assets
npx nx g @application-platform/workspace:angular-application control-ui --scope=z21 --prefix=z21 --port=4280
```

## Libraries

Use a short kebab-case name without the scope. The second example creates
`libs/z21-suite/locomotive`, registers the project as `z21-locomotive` and
exposes it through `@application-platform/z21-locomotive`.

| Scope        | Library directory     |
| ------------ | --------------------- |
| `z21`        | `libs/z21-suite`      |
| `stream`     | `libs/stream-overlay` |
| Other scopes | `libs/<scope>`        |

Choose `agnostic`, `browser` or `node` for TypeScript libraries.
Angular libraries target the browser. Use `--help` for the supported library types.

With `--assets`, place public files in `src/assets`. Applications importing
the library automatically receive them under `assets/<scope>-<name>/`.
See [asset configuration](../assets/README.md).

## Angular applications

Applications keep their supplied name under `apps/<name>`. Choose an unused
port and an Angular selector prefix. The generator creates a separate
`<name>-theme.scss` and `palettes/_<name>.scss` under
`libs/shared/ui-theme/src/lib/theme/themes`. Edit the palette to customize
light and dark colors independently of other applications.

The generated build uses the workspace asset executors and version metadata.
Add application-specific backend dependencies or proxies separately.
For a new scope, review the dependency boundaries in the root ESLint configuration.

## Verification

```bash
npx nx run-many -t lint typecheck test -p workspace-nx-plugin
npx nx run workspace-nx-plugin:integration-test
```

CI runs this target for pull requests and pushes to `main` only when the root
`package.json` changes. Lockfile-only changes do not trigger it.

Run the integration test after upgrading Nx or Angular. It uses the installed
dependencies and Git to create an isolated workspace in the system temp directory.
It generates all three projects, verifies their Nx targets and runs lint,
typechecks and tests. It then imports the Angular library through a route,
builds the app for production and checks the library asset and version metadata
in the browser output. The temporary workspace is removed on success or failure.

The generators compose the installed Nx Angular and JavaScript generators.
Workspace templates live in `src/templates`. Vitest discovers projects under
`apps` and `libs` automatically. Storybook and Z21 E2E use separate test targets.
