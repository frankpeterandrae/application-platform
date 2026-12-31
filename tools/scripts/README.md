# Workspace scripts

Run from the repository root with `npm exec -- nx run scripts:<target> -- <arguments>`.
Targets that write files, query external services or start watchers are uncached.
Applications and hooks can call the entry points directly to avoid nested Nx processes.
Use `npm exec -- nx show project scripts` for the exact commands.

| Target                                  | Arguments and effects                                                                                                                                                                    |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ai-review`                             | Generates a local Markdown review containing branch changes, working tree changes and optional Nx checks.                                                                                |
| `combine-licenses`                      | Combine `tmp/foss-licenses.json` and font licenses under `dist/production/assets/licenses`. Use `npm run foss` to collect licenses first.                                                |
| `coverage-pr`                           | Optional base ref (default `origin/main`). Clears `test-result`, runs affected tests and writes PR coverage under `tmp/coverage`.                                                        |
| `coverage-report`                       | Merges existing LCOV files into `tmp/coverage/lcov.info` and writes `coverage-report.json`. CI supplies `COVERAGE_PROJECTS` as a JSON list of Nx names. Every listed report is required. |
| `db-import`                             | `--db FILE --data DIR` imports a Paint snapshot. Add `--initialize --migrations DIR` to prepare the database instead.                                                                    |
| `db-migrate`                            | `--db FILE --namespace NAME --migrations DIR` applies migrations.                                                                                                                        |
| `generate-htaccess`, `generate-sitemap` | Read homepage routes and write `.htaccess` and `sitemap.xml` in `dist/production`.                                                                                                       |
| `get-pr-findings`                       | Run `npm run sonar:pr-findings -- NUMBER` for new PR findings or `npm run sonar:main-findings` for all open and confirmed issues on `main`. Reports go to `tmp/sonar`.                   |
| `migrate-dat`                           | `input.dat [output.json] [map-name]` converts a legacy StarMap. Use exact case within the working directory. Links and junctions are rejected.                                           |
| `nfc-probe`                             | Requires a connected reader and native PC/SC support. See [NFC setup](../../apps/stream-suite/server/docs/nfc.md).                                                                       |
| `package-streamdeck-translations`       | Pass the path to `i18n.configuration` and the existing plugin directory. Writes German and English catalogs.                                                                             |
| `package-z21`                           | Builds locally or takes two checkout directories (UI, server) with built components. Replaces `release/`. Also available as `npm run package:z21`.                                       |
| `seed-db`                               | Inserts sample paints. Set `DB_PATH` to a migrated scratch database. Defaults to `../databases/stream-suite.db`. For all database commands `DB_PATH` overrides `--db`.                   |
| `sort-exports`                          | Accepts staged paths. Reorders export lines in `index.ts` in place.                                                                                                                      |
| `watch-css`                             | Watch shared theme SCSS and regenerate `styles.css` until stopped.                                                                                                                       |

The IntelliJ Textmodules plugin generates catalogs and TypeScript keys from the
[translation sources](../../README.md#internationalization). The old hook only received
JS and TS paths and could never process a German JSON catalog. The one-off report
directory and Vitest rewrite scripts are superseded by `vitest.project.ts`.

Run `npm exec -- nx run-many -t test lint typecheck -p "tools/**"` to check all five tools.
Vitest writes `test-result/<projectRoot>/coverage/lcov.info` inside the cached output.

## Local AI Review

Generate a local Markdown report for manual code reviews.

```bash
npm run ai:review
```

Include available quality checks and untracked file contents:

```bash
npm run ai:review -- --include-untracked --lint --test --typecheck
```

Reports are written to `tmp/ai/review-<timestamp>.md`.

### Options

| Option                | Description                                                            |
| --------------------- | ---------------------------------------------------------------------- |
| `--include-untracked` | Include filtered contents of untracked files.                          |
| `--lint`              | Run available lint targets.                                            |
| `--test`              | Run available `test` and `test-storybook` targets.                     |
| `--typecheck`         | Run available typecheck targets.                                       |
| `--fresh`             | Bypass the Nx cache for requested checks.                              |
| `--serial`            | Execute checks sequentially instead of running up to two concurrently. |

### Change Detection

The report includes the following change categories:

- Committed changes since the merge base.
- Staged changes.
- Unstaged changes.
- Untracked files.

The comparison base is resolved in the following order:

1. `origin/main`
2. `main`

If neither comparison base is available, committed changes are excluded
and the report contains a warning.

Remote references are not fetched automatically. Update them manually
when a recent comparison base is required.

Affected Nx projects are determined from all included file paths.

### Storybook Tests

The `--test` option automatically includes `test-storybook` for affected
projects providing this target.

Browser-based Storybook tests require Chromium:

```bash
npx playwright install chromium
```

Storybook tests may significantly increase execution time, especially
when bypassing the Nx cache.

Individual target lookup failures and failed checks are reported
without preventing independent checks from running.

### Privacy and Limitations

Potentially sensitive paths and file contents are excluded automatically.
File size and report size limits apply.

Always review the generated report before sharing it.
