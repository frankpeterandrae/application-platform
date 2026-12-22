# Application versioning

An application opts in with the Nx project tag `release:app`. Stable Git tags use
`<nx-project-name>@MAJOR.MINOR.PATCH`. Existing Homepage date markers have a
different format and stay outside version selection.

New applications opt in by adding the `release:app` tag to their Nx project.
The first successful release automatically creates an initial version of
`0.0.0` if no stable application tags exist.

Subsequent releases follow the standard semantic versioning rules.

## Bump rules

- `fix` and `perf` raise patch, `feat` raises minor, and `!` or a
  `BREAKING CHANGE:` footer raises major, including for 0.x versions.
- `refactor`, `chore`, and nonconventional messages raise patch when product
  files changed. `docs`, `test`, `ci` and `style` entries have no bump
  unless marked breaking. Use a separate conventional line for an actual
  product change in a mixed squash commit.
- The Nx graph uses production source edges, explicit dependencies and copied
  build assets to propagate a library change to its consumers. Test-only
  edges and typical test, documentation, lint and CI paths are ignored.
  Test-only edits to Nx project configuration are ignored as well. Root npm
  runtime dependency declarations are matched to production imports. Standalone
  root lockfile or global tooling changes do not trigger a bump.
- An app gets the highest applicable bump since its last reachable stable tag.
  A change must intersect the net product diff, so an exact revert before
  release does not create a bump. For squash commits, the subject and
  conventional body lines are evaluated together. Known Nx project scopes
  limit the bump to the app or its dependency; unscoped and unknown scopes
  apply to the affected product paths. If every recognized scope points
  elsewhere, the affected app receives a patch. For a plain merge commit,
  the side commits are matched to the net integration changes by path.

## CI, deployment and manual packaging

```sh
git fetch origin main --tags
npm exec -- tsx tools/versioning/release-apps.ts --dry-run
npm exec -- nx run versioning:test
```

Run the preview from the intended source checkout. On main, the release job is
queued after successful CI, refreshes tags under a shared concurrency group,
and ignores releases already superseded by a newer tag. It builds the apps
with temporary local tags at the tested commit, then pushes the tags atomically.
A later successful run can pick up product changes from an earlier failed run.
For a new app, create the approved initial tag on a CI-verified main commit
before enabling its `release:app` tag.

The Homepage deployment reads the tagged checkout and records the tag and
commit in the Actions summary after a successful FTPS transfer. Use **Re-run
failed jobs** to retry deployment with the same tag. A queued deployment for
an older tag is skipped once a newer Homepage tag exists. PHP has its own
build package and is outside the Homepage FTP payload.

Use **Package Z21 from application tags** on main and select each component's
tag. The downloaded Actions artifact contains both parts and their individual
`version.json` files. Choose a compatible pair when combining
components from different commits. For a local package, run
`npm run package:z21`. Yamaha can use its existing `package-plugin` and `pack-plugin`
targets when a manual publication is added. The workflows do not publish to
npm, create GitHub Releases, or send packages to a storefront.

## Build metadata

Each application build includes `version.json` with `app`, `version` and
`commit`. In Angular builds it is alongside `index.html`. Node and PHP ship
it in their output directory. Stream Deck copies it into the plugin directory
and writes `MAJOR.MINOR.PATCH.0` into the staged manifest. Tauri reads a
generated config override and embeds the browser build, including its
metadata. For development builds, both native manifests use the numeric
core required by installer and plugin formats while `version.json` carries
the full development version.

### Git status, build identity and release impact

- **Git dirty state** includes staged, unstaged and untracked changes, even
  when Git hides untracked files in normal status output. Tagging checks
  the entire checkout before and after the build, including stories and docs.
- **Build source state** includes the full HEAD SHA and a digest of relevant
  local changes. It follows the app's transitive Nx dependencies, including
  implicit edges and assets. It applies the project exclusions in Nx
  `production` and conservatively keeps shared tools and unowned paths.
  Nx edges can include test-only dependencies.
- **Release impact** uses committed product changes since the app tag,
  production imports, implicit dependencies, application assets and commit
  messages. It also excludes test-only edges, documentation and tooling
  changes that do not affect a product.

`ProductFiles` separates stories and MDX documentation from product content.
MDX under `public/`, under `src/assets/` or matched by application assets
counts as product content. Asset globs and exclusions apply to both native
build assets and `metadata.assets`. Storybook-only declarations do not
promote MDX. In mixed directories Storybook lists individual documentation
files. Restart Storybook after adding new MDX files there.

The uncached `version-metadata` target writes
`tmp/versioning/<app>/version.json`. Nx hashes that output through
`versionedBuild`, so the same metadata drives the build and its cache key.
This covers published MDX even though the generic `production` glob excludes
MDX. Tags of other applications and local edits in unrelated projects
do not change the app's metadata.

At the selected stable app tag a build without a local digest uses the
exact version. Other builds use `<base>-dev+g<full-sha>` and append
`.dirty.<digest>` for relevant changes. The fallback base is `0.0.0`.
Every new HEAD changes the cache key, including a story-only commit.

## Nx Release dry run

Nx 24.1's independent `ReleaseClient` dry run with Conventional Commits,
`{projectName}@{version}`, and Git commit/push disabled resolved Starmap
from its initial tag, but resolved Homepage from a legacy date marker.
The release script handles strict stable tags, filtered production edges
and the build-before-push transaction for all app types.
