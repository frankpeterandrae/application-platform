# Application Platform

[![Main CI](https://github.com/frankpeterandrae/application-platform/actions/workflows/main.yml/badge.svg?branch=main)](https://github.com/frankpeterandrae/application-platform/actions/workflows/main.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=frankpeterandrae_angular-apps&metric=alert_status)](https://sonarcloud.io/dashboard?id=frankpeterandrae_angular-apps)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=frankpeterandrae_angular-apps&metric=coverage)](https://sonarcloud.io/dashboard?id=frankpeterandrae_angular-apps)
[![Reliability Rating](https://sonarcloud.io/api/project_badges/measure?project=frankpeterandrae_angular-apps&metric=reliability_rating)](https://sonarcloud.io/summary/new_code?id=frankpeterandrae_angular-apps)
[![Lines of code](https://sonarcloud.io/api/project_badges/measure?project=frankpeterandrae_angular-apps&metric=ncloc)](https://sonarcloud.io/summary/new_code?id=frankpeterandrae_angular-apps)

Nx monorepo for web applications, backend services, desktop applications,
Stream Deck plugins and shared libraries.

## Applications

| Application                                             | Description                                          |
| ------------------------------------------------------- | ---------------------------------------------------- |
| [Homepage](apps/homepage)                               | Personal website and paint catalogue                 |
| [PHP API](apps/php-api)                                 | PHP backend                                          |
| [Starmap](apps/starmap)                                 | Star map editor for web and desktop                  |
| [Stream Suite UI](apps/stream-suite/ui)                 | Streaming dashboard and OBS overlays                 |
| [Stream Suite Server](apps/stream-suite/server)         | Streaming backend, paint management and integrations |
| [Paint Selector](apps/streamdeck/paint-selector-plugin) | Stream Deck plugin for paint selection               |
| [Yamaha TSR-700](apps/streamdeck/yamaha-tsr700)         | Stream Deck plugin for Yamaha AV receivers           |
| [Z21 UI](apps/z21-ui)                                   | Model railway control interface                      |
| [Z21 Server](apps/z21-server)                           | Z21 command station communication                    |
| [Storybook](apps/ui-storybook)                          | Component development and documentation              |

## Getting Started

Use the Node.js version specified in [`.nvmrc`](.nvmrc).

```bash
npm ci
```

On Windows, native dependencies may require Python 3 and Visual Studio C++ Build Tools.
If necessary, configure `NODE_GYP_FORCE_PYTHON`.

## Development

```bash
npm run build
npm run lint
npm run typecheck
npm run test
```

Run individual project targets using Nx:

```bash
npx nx run <project>:<target>
```

For application-specific commands and configuration, see the respective application README.

### Unit Tests

Unit tests generate coverage reports automatically.
Reports are available under `test-result/<projectRoot>/coverage/`.

### End-to-End Tests

```bash
npm run e2e:install
npm run e2e
```

On Linux, install the required system dependencies using:

```bash
npx playwright install --with-deps chromium firefox webkit
```

### Storybook

```bash
npx nx run ui-storybook:storybook
```

## Internationalization

Maintain translations in the `.tm` files under each project's
`src/textmodules` directory using the IntelliJ Textmodules plugin (0.2.0).

Generate and commit the updated translation catalogs and `i18n.ts` files.

## Workspace scripts

See [tools/scripts](tools/scripts/README.md) for Nx targets, arguments and coverage reports.
