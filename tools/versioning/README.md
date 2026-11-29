# Initial application versions (issue #68)

The bootstrap is read-only. It calculates candidate versions, not actual historical releases.
Use a full clone (not shallow) and fetch main before running:

    git fetch origin main --tags
    npx tsx tools/versioning/bootstrap-versions.ts --ref origin/main
    npx tsx tools/versioning/bootstrap-versions.ts --ref origin/main --json > bootstrap-report.json
    npx vitest run --config tools/versioning/vitest.config.mts

The report records the exact reference SHA, first appearance, roots, bump counts, existing
manifest versions and individual commit evidence. The base is 0.1.0 on first appearance.
Each first-parent integration increases an existing app at most once. Tests/docs/CI/style
are excluded; ambiguous product changes are reported. Runtime dependency changes can
propagate through historical project configuration, TypeScript aliases, imports and style
references. Deleted dependencies are considered using both before and after snapshots.

This is a static reconstruction, NOT an execution of every historical Nx version.
Review unmapped historical projects, unresolved scopes, global configuration/lockfile
changes and unscoped multi-app commits. A calculated version is not a maturity guarantee.
The PHP API is a path-based app because it has no Nx project.json. The Yamaha tag uses its
actual Nx name, streamdeck-yamaha-tsr700. Four-part Stream Deck manifest versions are reported
as-is; they do not automatically override SemVer.

## Approval and initial tags

1. Review the JSON evidence and select a version for each of the ten apps, including any
   justified corrections. Keep the approved reference SHA and version table together.
2. Ensure that reference is the agreed main commit, CI has passed, and the old
   date-based tagging workflow cannot run concurrently with initialization.
3. Fetch tags again and verify the proposed app tag names do not already exist. If an
   exact approved tag already points to the approved SHA, treat it as already initialized;
   if any existing tag differs or another tag exists for that app, stop and investigate.
4. Create only the approved tags at that SHA, and push all missing tags atomically using
   git push --atomic origin with the explicit refs/tags/... refspecs. Never force-push,
   delete, or recreate existing tags. Verify remote tag refs afterward.
5. Activate automatic versioning from #67 only after all initial tags are verified.

There is deliberately no tag-writing mode in the analysis script. Historical intermediate
versions are never materialized. No npm publication or GitHub release is triggered.

## Historical refinements

Historical `feature:` and `chor:` aliases are recognized only in bootstrap mode. Legacy `Add` messages are minor candidates flagged for review, except known maintenance-only subjects. Leading copyright-only changes and test-helper paths are excluded. The verified former roots `apps/frankpeterandrae.de` and `apps/stream-deck-paint-selector` are mapped to their current apps. Direct app changes and changes to reachable product-specific libraries use the classified bump. Product namespaces are libs/homepage (including historical libs/colour-rack), libs/demo, libs/starmap, libs/z21-suite and libs/stream-overlay. Only changed libraries reachable in the historical graph qualify, so UI/server do not automatically share bumps. Shared and other dependencies, including root runtime package upgrades, default to patch; indirect breaking changes are flagged for review. The report retains direct/indirect totals and adds impactKind, productLibraryChanges and sharedChanges. Leading HTML/SVG copyright-only edits are excluded as well. Mixed test-helper and runtime changes remain patch candidates; the historical Vitest configuration commit also changed runtime dependencies, and the Z21 comment/test audit changed production code, so neither is excluded by subject alone.
