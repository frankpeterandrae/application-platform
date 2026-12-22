# Application versioning

An application opts in with the Nx project tag `release:app`. Stable Git tags use
`<nx-project-name>@MAJOR.MINOR.PATCH`. Existing Homepage date markers have a
different format and stay outside version selection.

The initial tags already exist on `origin` at
`64815bd2e8e00e71d60032f5be6e2438c2f96e0e`.

| Nx project               | Initial version |
| ------------------------ | --------------- |
| homepage                 | 0.22.0          |
| php-api                  | 0.1.2           |
| starmap                  | 0.14.0          |
| stream-overlay-ui        | 0.8.0           |
| stream-overlay-server    | 0.5.1           |
| z21-ui                   | 0.26.0          |
| z21-server               | 0.36.2          |
| paint-selector-plugin    | 0.4.0           |
| streamdeck-yamaha-tsr700 | 0.2.0           |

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
`version.json` files. This also supports the original bootstrap tags, which
predate the build integration. Choose a compatible pair when combining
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

---

# Initial application versions (issue #68)

The bootstrap is read-only. It calculates candidate versions, not actual historical releases.
Use a full clone (not shallow) and fetch main before running:

    git fetch origin main --tags
    npx tsx tools/versioning/bootstrap-versions.ts --ref origin/main
    npx tsx tools/versioning/bootstrap-versions.ts --ref origin/main --json > bootstrap-report.json
    npm exec -- nx run versioning:test

The report records the exact reference SHA, first appearance, roots, bump counts, existing
manifest versions and individual commit evidence. The base is 0.1.0 on first appearance.
Each first-parent integration increases an existing app at most once. Tests/docs/CI/style
are excluded; ambiguous product changes are reported. Runtime dependency changes can
propagate through historical project configuration, TypeScript aliases, imports and style
references. Deleted dependencies are considered using both before and after snapshots.

This is a static reconstruction, NOT an execution of every historical Nx version.
Review unmapped historical projects, unresolved scopes, global configuration/lockfile
changes and unscoped multi-app commits. A calculated version is not a maturity guarantee.
In the historical analysis the PHP API is identified by path. The Yamaha tag uses its
actual Nx name, streamdeck-yamaha-tsr700. Four-part Stream Deck manifest versions are reported
as-is; they do not automatically override SemVer.

## Approval and initial tags

1. Review the JSON evidence and select a version for each of the ten apps, including any
   justified corrections. Keep the approved reference SHA and version table together.
2. Ensure that reference is the agreed main commit, CI has passed, and the old
   date-based tagging workflow cannot run concurrently with initialization.
3. Fetch tags again and verify the proposed app tag names do not already exist. If an
   exact approved tag already points to the approved SHA, treat it as already initialized;
   if any existing tag differs or another stable SemVer tag exists for that app, stop and investigate.
4. Create only the approved tags at that SHA, and push all missing tags atomically using
   git push --atomic origin with the explicit refs/tags/... refspecs. Never force-push,
   delete, or recreate existing tags. Verify remote tag refs afterward.
5. Activate automatic versioning from #67 only after all initial tags are verified.

There is deliberately no tag-writing mode in the analysis script. Historical intermediate
versions are never materialized. No npm publication or GitHub release is triggered.

## Historical refinements

Historical `feature:` and `chor:` aliases are recognized only in bootstrap mode. Legacy `Add` messages are minor candidates flagged for review, except known maintenance-only subjects. Leading copyright-only changes and test-helper paths are excluded. The verified former roots `apps/frankpeterandrae.de` and `apps/stream-deck-paint-selector` are mapped to their current apps. Direct app changes and changes to reachable product-specific libraries use the classified bump. Product namespaces are libs/homepage (including historical libs/colour-rack), libs/demo, libs/starmap, libs/z21-suite and libs/stream-overlay. Only changed libraries reachable in the historical graph qualify, so UI/server do not automatically share bumps. Shared and other dependencies, including root runtime package upgrades, default to patch; indirect breaking changes are flagged for review. The report retains direct/indirect totals and adds impactKind, productLibraryChanges and sharedChanges. Leading HTML/SVG copyright-only edits are excluded as well. Mixed test-helper and runtime changes remain patch candidates; the historical Vitest configuration commit also changed runtime dependencies, and the Z21 comment/test audit changed production code, so neither is excluded by subject alone.
