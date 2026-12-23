import { expect, it } from 'vitest';

import { loadCoverage, normalizePath } from './coverage-utils';

it('resolves tool sources exactly once for either LCOV root', () => {
	const report = 'test-result/tools/scripts/coverage/lcov.info';
	const source = 'tools/scripts/coverage/report.ts';
	expect(normalizePath('coverage\\report.ts', report)).toBe(source);
	expect(normalizePath(source, report)).toBe(source);
	expect(normalizePath('coverage/report.ts', report)).toBe(source);
});

it('fails when an expected project report is missing', async () => {
	await expect(loadCoverage(['tools/missing-project'])).rejects.toThrow('missing-project');
});
