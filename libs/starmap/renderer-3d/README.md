# Starmap 3D Renderer

Angular library providing interactive three-dimensional
star map visualization using Three.js and WebGL.

## Development

```bash
npx nx test starmap-renderer-3d
npx nx lint starmap-renderer-3d
npx nx typecheck starmap-renderer-3d
```

## Public API

Import from `@application-platform/starmap-renderer-3d`.

| Export                 | Purpose                          |
| ---------------------- | -------------------------------- |
| `StarMap3dComponent`   | Interactive 3D map visualization |
| `WebglRendererFactory` | WebGL renderer creation          |

### Component Inputs

| Input       | Type           | Required |
| ----------- | -------------- | -------- |
| `systems`   | `StarSystem[]` | Yes      |
| `jumpLinks` | `JumpLink[]`   | Yes      |
| `nebulae`   | `Nebula[]`     | Yes      |

### Component Methods

| Method            | Purpose                                 |
| ----------------- | --------------------------------------- |
| `fitToViewport()` | Fit the scene to the available viewport |

## Dependencies

- [Domain](../domain) – star map models and types.
- [Three.js](https://threejs.org/) – 3D rendering.

## Features

- Star system, jump link and nebula rendering.
- Interactive camera controls.
- System labels with visibility and collision handling.
- Automatic scene updates when input data changes.

## Requirements

A WebGL-capable rendering environment is required.
