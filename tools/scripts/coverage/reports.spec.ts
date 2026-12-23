import { EventEmitter } from 'node:events';
import { existsSync } from 'node:fs';

import { expect, it, vi } from 'vitest';

import { workspace } from '../test-setup';

import { prCoverage } from './pr';
import { coverageReport } from './report';

vi.mock('@nx/devkit', () => ({
	createProjectGraphAsync: async () => ({
		nodes: { scripts: { data: { root: 'tools/scripts' } }, app: { data: { root: 'apps/sample' } } }
	})
}));

const { spawn, git } = vi.hoisted(() => ({ spawn: vi.fn(), git: vi.fn() }));
vi.mock('node:child_process', async () => {
	const { promisify } = await import('node:util');
	return { spawn, execFile: Object.assign(vi.fn(), { [promisify.custom]: git }) };
});

const toolReport = 'test-result/tools/scripts/coverage/lcov.info';
const appReport = 'test-result/apps/sample/coverage/lcov.info';
const source = 'tools/scripts/report.ts';
const record = (hits: number) =>
	[
		'TN:',
		'SF:' + source,
		'FN:2,run',
		'FNDA:' + hits + ',run',
		'BRDA:2,0,0,' + (hits || '-'),
		'BRDA:2,0,1,-',
		'DA:2,' + hits,
		'DA:3,0',
		'DA:4,1',
		'end_of_record',
		''
	].join('\n');

it('merges mixed LCOV reports using maximum hits and excludes Sonar patterns and stale projects', async () => {
	const { put, read } = workspace();
	vi.stubEnv('COVERAGE_PROJECTS', '["scripts","app"]');
	put('sonar-project.properties', 'sonar.coverage.exclusions=**/*.model.ts,**/main.ts');
	put(toolReport, record(0) + 'SF:main.ts\nDA:1,0\nend_of_record\n');
	put(appReport, record(2) + 'SF:src/item.model.ts\nDA:1,0\nend_of_record\n');
	put('test-result/libs/stale/coverage/lcov.info', 'SF:stale.ts\nDA:1,0\nend_of_record\n');
	await coverageReport();
	const report = JSON.parse(read('tmp/coverage/coverage-report.json'));
	expect(report.files).toHaveLength(1);
	expect(report.files[0]).toMatchObject({ file: source, uncoveredLines: [3] });
	expect(report.summary).toMatchObject({
		lines: { covered: 2, total: 3 },
		branches: { covered: 1, total: 2 },
		functions: { covered: 1, total: 1 },
		coverage: { percent: 60 }
	});
	expect(read('tmp/coverage/lcov.info').trim()).toEqual(record(2).trim());
});

it('rejects a partial set of expected reports even if a tool report exists', async () => {
	const { put } = workspace();
	vi.stubEnv('COVERAGE_PROJECTS', '["scripts","app"]');
	put('sonar-project.properties', '');
	put(toolReport, record(1));
	await expect(coverageReport()).rejects.toThrow(/lcov.info/);
	expect(existsSync('tmp/coverage/lcov.info')).toBe(false);
});

it('rejects an empty local report directory', async () => {
	workspace();
	vi.stubEnv('COVERAGE_PROJECTS', undefined);
	await expect(coverageReport()).rejects.toThrow('No lcov.info');
});

it('runs affected tests against the merge base and restricts PR metrics to added lines', async () => {
	const { put, read } = workspace();
	process.argv = [process.execPath, 'pr.ts', 'feature-base'];
	put('sonar-project.properties', '');
	put(appReport, 'stale');
	git.mockResolvedValueOnce({ stdout: 'abc123\n' }).mockResolvedValueOnce({
		stdout: [
			'diff --git a/file b/file',
			'+++ b/' + source,
			'@@ -1 +2,2 @@',
			'@@ -10 +12,0 @@',
			'+++ b/apps/sample/file.ts',
			'@@ -1 +1 @@'
		].join('\n')
	});
	spawn.mockImplementationOnce(() => {
		const child = new EventEmitter();
		expect(existsSync(appReport)).toBe(false);
		put(toolReport, record(1));
		queueMicrotask(() => child.emit('exit', 0));
		return child;
	});
	await prCoverage();
	expect(spawn).toHaveBeenCalledWith(
		'npx',
		expect.arrayContaining(['affected', '--base=abc123', '--configuration=ci']),
		expect.anything()
	);
	expect(git).toHaveBeenCalledWith('git', expect.arrayContaining(['diff', 'feature-base...HEAD', 'tools']));
	expect(JSON.parse(read('tmp/coverage/coverage-pr.json'))).toMatchObject({
		base: 'feature-base',
		head: 'HEAD',
		summary: { lines: { covered: 1, total: 2 } },
		files: [{ file: source, uncoveredLines: [3] }]
	});
	expect(read('tmp/coverage/lcov.info')).toContain('DA:4,1');
});

it('propagates failed Nx tests instead of publishing stale results', async () => {
	workspace();
	git.mockResolvedValueOnce({ stdout: 'abc123' });
	spawn.mockImplementationOnce(() => {
		const child = new EventEmitter();
		queueMicrotask(() => child.emit('exit', 1));
		return child;
	});
	await expect(prCoverage()).rejects.toThrow('npx exited with code 1');
	expect(existsSync('tmp/coverage/coverage-pr.json')).toBe(false);
});
