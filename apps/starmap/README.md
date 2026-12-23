# Starmap

Application for creating, editing and visualizing star maps in 2D and 3D.
Available as an Angular web application and a Tauri desktop application.

## Development

```bash
npx nx serve starmap
npx nx build starmap
npx nx test starmap
npx nx e2e starmap-e2e
```

Available at http://127.0.0.1:4230.

### Desktop

Install the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/).

```bash
npx nx run starmap:desktop-dev
npx nx run starmap:desktop-build
```

## Architecture

- [Domain](../../libs/starmap/domain) – domain models.
- [Data Access](../../libs/starmap/data-access) – state management and serialization.
- [Editor](../../libs/starmap/editor) – map editing.
- [Map](../../libs/starmap/map) – 2D visualization.
- [3D Renderer](../../libs/starmap/renderer-3d) – 3D visualization.

## Persistence

Star maps use a versioned JSON file format (version 1), independent of the
domain model and storage implementation.

- **Web:** Loads the bundled map from `assets/maps/starmap.json`.
  Changes must be saved manually using file export.
- **Desktop:** Automatically saves changes to `starmap.json` alongside the
  executable. The bundled map is used if no workspace file exists.
  The executable directory must be writable.

Both variants support manual JSON import and export.

Legacy `.dat` files can be converted using the
[migration script](../../tools/scripts/starmap/migrate-dat.ts).
