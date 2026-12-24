/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import { chooseBump, classify, closure, highest, increment, isProductPath, withoutCopyright } from './version-rules';

describe('version rules', () => {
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

	it('handles unknown and breaking rule combinations', () => {
		expect(highest([])).toBe('none');
		expect(classify('custom(scope): update')).toEqual([{ bump: 'patch', scope: 'scope', uncertain: true }]);
		expect(classify('feat(ui): add\n\nBREAKING CHANGE: replace API')).toEqual([{ bump: 'major', uncertain: false, scope: 'ui' }]);
		expect(chooseBump([{ bump: 'minor', uncertain: false, scope: 'other' }], new Set(['ui']), new Set(['ui', 'other']))).toEqual({
			bump: 'patch',
			uncertain: true
		});
	});

	it('compares source without copyright blocks', () => {
		expect(withoutCopyright('/* Copyright 2026 */\nconst value = 1;')).toBe('const value = 1;');
		expect(withoutCopyright('/* @ts-expect-error reason */\nconst value = 1;')).toContain('@ts-expect-error');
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
