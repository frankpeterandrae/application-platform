/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
	appBump,
	chooseBump,
	classify,
	closure,
	highest,
	highestImpact,
	impactKind,
	increment,
	isProductPath,
	withoutCopyright
} from './version-rules';

describe('historical version rules', () => {
	it('increments independent SemVer components', () => {
		expect(increment([0, 7, 9], 'minor')).toEqual([0, 8, 0]);
		expect(increment([0, 7, 9], 'major')).toEqual([1, 0, 0]);
		expect(increment([0, 7, 9], 'patch')).toEqual([0, 7, 10]);
		expect(increment([0, 7, 9], 'none')).toEqual([0, 7, 9]);
	});

	it.each([
		['feat(ui): add editor', 'minor'],
		['fix: repair navigation', 'patch'],
		['perf: speed up load', 'patch'],
		['refactor: simplify build', 'patch'],
		['chore: update runtime dependencies', 'patch'],
		['docs: explain setup', 'none'],
		['test: add coverage', 'none'],
		['ci: update workflow', 'none'],
		['style: format source', 'none'],
		['feat(api)!: remove endpoint', 'major'],
		['fix: update interface\n\nBREAKING CHANGE: remove field', 'major']
	] as const)('classifies %s', (message, bump) => {
		expect(highest(classify(message).map((rule) => rule.bump))).toBe(bump);
	});

	it('flags legacy commits', () => {
		expect(classify('initial changes')).toEqual([{ bump: 'patch', uncertain: true }]);
	});

	it('selects the highest relevant scoped change for each app', () => {
		const rules = classify('feat(homepage): add color rack\n\n- fix(z21-ui): correct speed\n- fix(homepage): correct navigation');
		const known = new Set(['homepage', 'z21-ui']);
		expect(chooseBump(rules, new Set(['homepage']), known).bump).toBe('minor');
		expect(chooseBump(rules, new Set(['z21-ui']), known).bump).toBe('patch');
	});

	it('marks unmatched scopes rather than dropping a product change', () => {
		expect(chooseBump(classify('fix(other): repair'), new Set(['homepage']), new Set(['other']))).toEqual({
			bump: 'patch',
			uncertain: true
		});
	});

	it('traverses transitive dependencies without getting stuck in cycles', () => {
		const graph = new Map([
			['app', new Set(['a'])],
			['a', new Set(['b'])],
			['b', new Set(['a'])]
		]);
		expect([...closure(['app'], graph)].sort()).toEqual(['a', 'app', 'b']);
	});

	it.each([
		'apps/z21-ui/src/main.spec.ts',
		'libs/shared/testing/__tests__/fixture.ts',
		'apps/z21-ui-e2e/src/login.spec.ts',
		'docs/setup.md',
		'apps/example/src/page.mdx',
		'libs/shared/example.stories.ts',
		'.github/workflows/main.yml',
		'apps/homepage/tsconfig.spec.json',
		'apps/homepage/vitest.config.mts'
	])('excludes %s', (file) => expect(isProductPath(file)).toBe(false));

	it.each([
		'apps/example/public/docs/intro.mdx',
		'libs/shared/src/assets/intro.mdx',
		'apps/homepage/src/main.ts',
		'apps/php-api/index.php',
		'libs/shared/ui-theme/src/theme.scss',
		'apps/starmap/src-tauri/tauri.conf.json'
	])('includes %s', (file) => expect(isProductPath(file)).toBe(true));
});

describe('bootstrap-specific rules', () => {
	it('recognizes historical aliases only when requested', () => {
		expect(classify('feature: add loco control', true)[0].bump).toBe('minor');
		expect(classify('feature: add loco control')[0].bump).toBe('patch');
		expect(classify('chor(z21): clean imports', true)[0].uncertain).toBe(false);
	});
	it('marks legacy feature guesses as uncertain', () => {
		expect(classify('Add i18n support', true)[0]).toEqual({ bump: 'minor', uncertain: true });
		expect(classify('Add copyright', true)[0].bump).toBe('none');
		expect(classify('Add Sonarlint', true)[0].bump).toBe('none');
	});
	it('limits indirect changes to a patch and preserves direct changes', () => {
		expect(appBump('minor', false)).toBe('patch');
		expect(appBump('major', false)).toBe('patch');
		expect(appBump('none', false)).toBe('none');
		expect(appBump('minor', true)).toBe('minor');
		expect(appBump('major', true)).toBe('major');
	});
	it('excludes standalone copyright updates but retains code changes', () => {
		expect(withoutCopyright('/* Copyright 2024 */\nconst x = 1;')).toBe(withoutCopyright('/* Copyright 2026 */\nconst x = 1;'));
		expect(withoutCopyright('/* Copyright 2024 */\nconst x = 1;')).not.toBe(withoutCopyright('/* Copyright 2026 */\nconst x = 2;'));
	});
	it('excludes test helper projects and IDE config', () => {
		expect(isProductPath('libs/shared/shared-node-test/src/index.ts')).toBe(false);
	});
});

describe('product library impact', () => {
	it.each([
		['homepage', 'libs/homepage/colour-rack'],
		['homepage', 'libs/colour-rack'],
		['starmap', 'libs/starmap/renderer-3d'],
		['z21-ui', 'libs/z21-suite/protocol'],
		['z21-server', 'libs/z21-suite/z21'],
		['stream-overlay-ui', 'libs/stream-overlay/dashboard'],
		['stream-overlay-server', 'libs/stream-overlay/paint-data-access']
	])('treats %s dependency %s as product-specific', (app, root) => {
		const kind = impactKind(app, ['apps/' + app], [root]);
		expect(kind).toBe('product-library');
		expect(appBump('minor', kind !== 'shared')).toBe('minor');
	});
	it('does not promote shared or unrelated libraries', () => {
		expect(impactKind('homepage', ['apps/homepage'], ['libs/shared/ui-theme'])).toBe('shared');
		expect(impactKind('homepage', ['apps/homepage'], ['libs/homepage-other'])).toBe('shared');
		expect(impactKind('homepage', ['apps/homepage'], [])).toBe('shared');
	});
	it('requires the dependency to be reachable and touched', () => {
		const graph = new Map([['apps/z21-ui', new Set(['libs/z21-suite/protocol'])]]);
		const reachable = closure(['apps/z21-ui'], graph);
		const changed = ['libs/z21-suite/z21'].filter((root) => reachable.has(root));
		expect(impactKind('z21-ui', ['apps/z21-ui'], changed)).toBe('shared');
		expect(changed).toEqual([]);
	});
	it('prioritizes direct changes across snapshots', () => {
		expect(highestImpact('product-library', 'direct')).toBe('direct');
		expect(highestImpact('shared', 'product-library')).toBe('product-library');
		expect(impactKind('homepage', ['apps/frankpeterandrae.de'], ['apps/frankpeterandrae.de'])).toBe('direct');
	});
	it('ignores HTML copyright-only edits but not template changes', () => {
		expect(withoutCopyright('<!-- Copyright 2024 -->\n<div>A</div>')).toBe(withoutCopyright('<!-- Copyright 2026 -->\n<div>A</div>'));
		expect(withoutCopyright('<!-- Copyright 2024 -->\n<div>A</div>')).not.toBe(
			withoutCopyright('<!-- Copyright 2026 -->\n<div>B</div>')
		);
	});
	it('keeps mixed test-helper and runtime changes as patch candidates', () => {
		expect(classify('add end-to-end testing helpers and update configuration for Z21 service', true)[0]).toEqual({
			bump: 'patch',
			uncertain: true
		});
		expect(isProductPath('apps/z21-server/src/main.ts')).toBe(true);
	});
});
