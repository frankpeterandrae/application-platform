import { resolve } from 'node:path';
import { expect, it } from 'vitest';

import { workspace } from '../test-setup';
import { createCoverageReport, loadCoverage, normalizePath, writeMergedLcov } from './coverage-utils';

it('resolves tool sources exactly once for either LCOV root', () => {
	const report = 'test-result/tools/scripts/coverage/lcov.info';
	const source = 'tools/scripts/coverage/report.ts';
	expect(normalizePath('coverage\\report.ts', report)).toBe(source);
	expect(normalizePath(source, report)).toBe(source);
	expect(normalizePath('coverage/report.ts', report)).toBe(source);
	expect(normalizePath(resolve(source), report)).toBe(source);
});

it('fails when an expected project report is missing', async () => {
	await expect(loadCoverage(['tools/missing-project'])).rejects.toThrow('missing-project');
});

it('filters changed lines, excludes configured globs, and serializes null branch hits', async () => {
	const { put, read } = workspace();
	put('sonar-project.properties', 'sonar.coverage.exclusions=**/*.model.ts,**/src/file?.ts,**/src/a+b.ts');
	const report = [
		'TN:',
		'SF:tools/sample.ts',
		'FN:10,z',
		'FN:2,a',
		'FNDA:1,z',
		'FNDA:0,a',
		'BRDA:10,0,0,-',
		'DA:10,0',
		'DA:2,1',
		'end_of_record',
		'SF:tools/another.ts',
		'DA:1,1',
		'end_of_record',
		'SF:src/file1.ts',
		'DA:1,1',
		'end_of_record',
		'SF:src/ignored.model.ts',
		'DA:1,1',
		'end_of_record',
		''
	].join('\n');
	put('test-result/tools/sample/coverage/lcov.info', report);

	const coverage = await loadCoverage(['tools/sample']);
	expect([...coverage.keys()]).toEqual(['tools/sample.ts', 'tools/another.ts']);

	const omitted = createCoverageReport(coverage, new Map([['other.ts', new Set([1])]]));
	expect(omitted.files).toEqual([]);
	const unchanged = createCoverageReport(coverage, new Map([['tools/sample.ts', new Set()]]));
	expect(unchanged.files).toEqual([]);

	await writeMergedLcov(coverage);
	const serialized = read('tmp/coverage/lcov.info');
	expect(serialized.indexOf('FN:2,a')).toBeLessThan(serialized.indexOf('FN:10,z'));
	expect(serialized).toContain('BRDA:10,0,0,-');
});
