# Assets Nx Plugin

Local Nx plugin for automatic asset discovery and configuration
across Angular applications and Storybook.

Assets are declared by their owning projects and resolved through
the Nx project graph, including transitive dependencies.

## Asset configuration

Declare assets in the project's `project.json`.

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

Applications automatically include assets from their dependencies.
Adding a library requires no additional asset configuration in
the consuming application.

### Properties

| Property    | Description                                                    |
| ----------- | -------------------------------------------------------------- |
| `glob`      | File matching pattern relative to the input directory.         |
| `input`     | Workspace-relative source directory. Supports `{projectRoot}`. |
| `output`    | Destination directory relative to the output root.             |
| `ignore`    | Optional file exclusion patterns.                              |
| `consumers` | Optional list of supported asset consumers.                    |

Use a unique output directory for each library to prevent conflicts.

### Consumers

By default, assets are available to all consumers.

| Consumer      | Usage                           |
| ------------- | ------------------------------- |
| `application` | Angular builds and dev servers. |
| `storybook`   | Storybook builds and previews.  |

Restrict assets to a specific consumer when required.

```json
{
	"glob": "*.json",
	"input": "{projectRoot}/src/storybook/assets",
	"output": "assets/storybook",
	"consumers": ["storybook"]
}
```

## Angular integration

Angular applications use the following executors.

| Target  | Executor                                             |
| ------- | ---------------------------------------------------- |
| `build` | `@application-platform/assets-nx-plugin:application` |
| `serve` | `@application-platform/assets-nx-plugin:dev-server`  |

Both executors resolve assets dynamically and delegate execution
to the original Angular builders.

Application-specific assets are declared in `metadata.assets`.
The `build.options.assets` configuration is managed by the plugin.

Shared build inputs and dependencies are configured in `nx.json`.

## Storybook integration

The [Storybook Nx Plugin](../storybook/README.md) uses the shared
asset discovery API to resolve and materialize static assets.

## Development

```bash
npx nx lint assets-nx-plugin
npx nx typecheck assets-nx-plugin
npx nx test assets-nx-plugin
```
