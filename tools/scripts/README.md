# Workspace scripts

Run from the repository root with `npm exec -- nx run scripts:<target> -- <arguments>`.
Targets that write files, query external services or start watchers are uncached.
Applications and hooks can call the entry points directly to avoid nested Nx processes.
Use `npm exec -- nx show project scripts` for the exact commands.

| Target                                  | Arguments and effects                                                                                                                                                                    |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `generate-htaccess`, `generate-sitemap` | Read homepage routes and write `.htaccess` and `sitemap.xml` in `dist/production`.                                                                                                       |
| `combine-licenses`                      | Combine `tmp/foss-licenses.json` and font licenses under `dist/production/assets/licenses`. Use `npm run foss` to collect licenses first.                                                |
| `sort-exports`                          | Accepts staged paths. Reorders export lines in `index.ts` in place.                                                                                                                      |
| `watch-css`                             | Watch shared theme SCSS and regenerate `styles.css` until stopped.                                                                                                                       |
| `package-streamdeck-translations`       | Pass the path to `i18n.configuration` and the existing plugin directory. Writes German and English catalogs.                                                                             |
| `package-z21`                           | Builds locally or takes two checkout directories (UI, server) with built components. Replaces `release/`. Also available as `npm run package:z21`.                                       |
| `db-migrate`                            | `--db FILE --namespace NAME --migrations DIR` applies migrations.                                                                                                                        |
| `db-import`                             | `--db FILE --data DIR` imports a Paint snapshot. Add `--initialize --migrations DIR` to prepare the database instead.                                                                    |
| `seed-db`                               | Inserts sample paints. Set `DB_PATH` to a migrated scratch database. Defaults to `../databases/stream-suite.db`. For all database commands `DB_PATH` overrides `--db`.                   |
| `nfc-probe`                             | Requires a connected reader and native PC/SC support. See [NFC setup](../../apps/stream-suite/server/docs/nfc.md).                                                                       |
| `migrate-dat`                           | `input.dat [output.json] [map-name]` converts a legacy StarMap. Use exact case within the working directory. Links and junctions are rejected.                                           |
| `get-pr-findings`                       | Pass a PR number to download findings to `tmp/sonar` or run `npm run sonar:pr-findings -- NUMBER`.                                                                                       |
| `coverage-pr`                           | Optional base ref (default `origin/main`). Clears `test-result`, runs affected tests and writes PR coverage under `tmp/coverage`.                                                        |
| `coverage-report`                       | Merges existing LCOV files into `tmp/coverage/lcov.info` and writes `coverage-report.json`. CI supplies `COVERAGE_PROJECTS` as a JSON list of Nx names. Every listed report is required. |

The IntelliJ Textmodules plugin generates catalogs and TypeScript keys from the
[translation sources](../../README.md#internationalization). The old hook only received
JS and TS paths and could never process a German JSON catalog. The one-off report
directory and Vitest rewrite scripts are superseded by `vitest.project.ts`.

Run `npm exec -- nx run-many -t test lint typecheck -p "tools/**"` to check all five tools.
Vitest writes `test-result/<projectRoot>/coverage/lcov.info` inside the cached output.
