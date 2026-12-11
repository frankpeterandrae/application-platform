# Storybook Nx Plugin

Local Nx plugin for automatic Storybook project and asset discovery.

## Responsibilities

- Discover Nx applications and libraries containing stories or MDX documentation.
- Create implicit project graph dependencies.
- Resolve transitive workspace dependencies.
- Discover and validate asset declarations.
- Detect duplicate asset mappings and destination collisions.
- Materialize static assets for Storybook.
- Generate the dynamic Storybook configuration.

## Structure

```text
tools/nx-plugins/storybook/
├── src/
│   ├── assets/
│   │   ├── asset-discovery.ts
│   │   ├── asset-discovery.spec.ts
│   │   ├── asset-materializer.ts
│   │   └── asset-materializer.spec.ts
│   ├── models.ts
│   ├── plugin.ts
│   ├── plugin.spec.ts
│   ├── project-discovery.ts
│   ├── project-discovery.spec.ts
│   └── storybook-config.ts
├── project.json
├── tsconfig.json
└── vitest.config.mts
```

## Project discovery

Projects are discovered based on their actual story files rather than project names or platform tags.

Supported file patterns:

- `**/*.stories.ts`
- `**/*.mdx`

Projects without stories may still be included as transitive dependencies.

Nested Nx projects are handled separately to prevent duplicate story discovery and incorrect project ownership.

## Nx project graph

The plugin registers dependencies from `ui-storybook` to projects containing stories.

The `createDependencies()` implementation uses the existing Nx plugin context.

It must not invoke `createProjectGraphAsync()` during project graph creation.

The Storybook configuration resolves the completed project graph lazily to avoid recursive graph construction.

## Asset discovery

Asset declarations are read from project metadata and application build configurations.

Library example:

```json
{
	"metadata": {
		"assets": [
			{
				"glob": "**/*",
				"input": "{projectRoot}/src/assets",
				"output": "assets/example",
				"ignore": ["**/*.test.json"]
			}
		]
	}
}
```

Asset processing consists of:

1. Reading and validating declarations.
2. Resolving source and destination paths.
3. Applying glob and ignore patterns.
4. Expanding declarations into individual files.
5. Deduplicating identical mappings.
6. Rejecting conflicting destination paths.
7. Materializing the resulting asset manifest.

Assets with different sources must not silently overwrite each other.

## Temporary assets

Storybook assets are materialized under `tmp/storybook/` in isolated temporary directories.

Concurrent Storybook builds and test processes must not overwrite or delete each other's assets.

Temporary directories are cleaned up during regular process termination. Abrupt process termination may leave temporary directories behind.

Do not remove the entire temporary Storybook directory while Storybook processes are running.

## Affected and cache integration

The Storybook targets use the `storybook` and `storybookGlobals` named inputs.

The global story and MDX patterns ensure that deleting the final story of a project still invalidates Storybook, even when the corresponding dynamic graph dependency disappears.

The local plugin is also an explicit dependency of `ui-storybook`.

Production build inputs exclude Storybook stories and documentation.

## Tests

```bash
npx nx run storybook-nx-plugin:test
npx nx run storybook-nx-plugin:typecheck
```

The tests use Vitest in a Node.js environment and temporary filesystem fixtures.

Test coverage includes project discovery, nested projects, transitive dependencies, asset validation, glob filtering, collision detection, materialization and Nx dependency creation.

## Related issues

- #74: Central Storybook integration.
- #87: Centralize asset configuration for applications and libraries.
- #88: Consolidate Build Source State, Git Dirty State and Release Impact.

The plugin must remain independent of the Demo application.
