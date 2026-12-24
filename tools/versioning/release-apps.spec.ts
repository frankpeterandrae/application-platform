/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ProjectGraph } from '@nx/devkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	createProjectGraphAsync: vi.fn(),
	readFileMapCache: vi.fn(),
	git: vi.fn(),
	appTags: vi.fn(),
	workingTreeChanges: vi.fn(),
	changedProductPaths: vi.fn(),
	graphDependencies: vi.fn(),
	projectTouched: vi.fn(),
	changeBump: vi.fn(),
	execFileSync: vi.fn(),
	spawnSync: vi.fn(),
	appendFileSync: vi.fn()
}));

vi.mock('@nx/devkit', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@nx/devkit')>();
	return { ...actual, createProjectGraphAsync: mocks.createProjectGraphAsync };
});

vi.mock('@nx/devkit/internal', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@nx/devkit/internal')>();
	return { ...actual, readFileMapCache: mocks.readFileMapCache };
});

vi.mock('node:child_process', async (importOriginal) => {
	const actual = await importOriginal<typeof import('node:child_process')>();
	return { ...actual, execFileSync: mocks.execFileSync, spawnSync: mocks.spawnSync };
});

vi.mock('node:fs', async (importOriginal) => {
	const actual = await importOriginal<typeof import('node:fs')>();
	return { ...actual, appendFileSync: mocks.appendFileSync };
});

vi.mock('./git-version', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./git-version')>();
	return { ...actual, git: mocks.git, appTags: mocks.appTags, workingTreeChanges: mocks.workingTreeChanges };
});

vi.mock('./release-impact', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./release-impact')>();
	return {
		...actual,
		changedProductPaths: mocks.changedProductPaths,
		graphDependencies: mocks.graphDependencies,
		projectTouched: mocks.projectTouched,
		changeBump: mocks.changeBump
	};
});

import { releaseApps } from './release-apps';

describe('releaseApps orchestration', () => {
	const graph: ProjectGraph = {
		nodes: {
			homepage: {
				name: 'homepage',
				type: 'app',
				data: { root: 'apps/homepage', tags: ['release:app'] }
			}
		},
		dependencies: { homepage: [] }
	};
	const originalOutput = process.env['GITHUB_OUTPUT'];
	const originalSummary = process.env['GITHUB_STEP_SUMMARY'];

	beforeEach(() => {
		vi.resetAllMocks();
		mocks.git.mockImplementation((...args: string[]) => {
			if (args.join(' ') === 'rev-parse HEAD') return 'head';
			if (args.join(' ') === 'rev-parse --is-shallow-repository') return 'false';
			if (args.join(' ') === 'rev-parse homepage@1.0.0^{commit}') return 'head';
			return '';
		});
		mocks.appTags.mockReturnValue([]);
		mocks.workingTreeChanges.mockReturnValue([]);
		mocks.changedProductPaths.mockReturnValue([]);
		mocks.projectTouched.mockReturnValue(false);
		mocks.createProjectGraphAsync.mockResolvedValue(graph);
		mocks.readFileMapCache.mockReturnValue({ fileMap: { projectFileMap: { homepage: [] } } });
		mocks.spawnSync.mockReturnValue({ status: 0, stderr: '' });
	});

	afterEach(() => {
		if (originalOutput === undefined) delete process.env['GITHUB_OUTPUT'];
		else process.env['GITHUB_OUTPUT'] = originalOutput;
		if (originalSummary === undefined) delete process.env['GITHUB_STEP_SUMMARY'];
		else process.env['GITHUB_STEP_SUMMARY'] = originalSummary;
		vi.restoreAllMocks();
	});

	it('prints an initial tag plan for each tagged application', async () => {
		const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

		await releaseApps();

		expect(JSON.parse(String(log.mock.calls[0][0]))).toMatchObject({
			head: 'head',
			planned: [{ app: 'homepage', tag: 'homepage@0.0.0', bump: 'none' }]
		});
	});

	it('rejects an unavailable project file map and a graph without release applications', async () => {
		mocks.readFileMapCache.mockReturnValue(undefined);
		await expect(releaseApps()).rejects.toThrow('Nx did not generate the project file map');

		mocks.readFileMapCache.mockReturnValue({ fileMap: { projectFileMap: {} } });
		mocks.createProjectGraphAsync.mockResolvedValue({ nodes: {}, dependencies: {} });
		await expect(releaseApps()).rejects.toThrow('No release applications in the Nx graph');
	});

	it('requires full history and a clean checkout before applying tags', async () => {
		mocks.git.mockImplementation((...args: string[]) =>
			args.join(' ') === 'rev-parse HEAD' ? 'head' : args.join(' ') === 'rev-parse --is-shallow-repository' ? 'true' : ''
		);
		await expect(releaseApps()).rejects.toThrow('Full Git history is required');

		mocks.git.mockImplementation((...args: string[]) =>
			args.join(' ') === 'rev-parse HEAD' ? 'head' : args.join(' ') === 'rev-parse --is-shallow-repository' ? 'false' : ''
		);
		mocks.workingTreeChanges.mockReturnValue([' M apps/homepage/src/main.ts']);
		await expect(releaseApps(true)).rejects.toThrow('Tagging requires a clean checkout');
		expect(mocks.git).not.toHaveBeenCalledWith('fetch', expect.anything());
	});

	it('builds before atomically publishing planned tags and writing GitHub outputs', async () => {
		process.env['GITHUB_OUTPUT'] = 'output-file';
		process.env['GITHUB_STEP_SUMMARY'] = 'summary-file';
		mocks.execFileSync.mockReturnValue('');

		await releaseApps(true);

		expect(mocks.git).toHaveBeenCalledWith('fetch', '--tags', 'origin', 'refs/heads/main:refs/remotes/origin/main');
		expect(mocks.git).toHaveBeenCalledWith('tag', 'homepage@0.0.0', 'head');
		expect(mocks.execFileSync).toHaveBeenCalledWith(
			process.execPath,
			expect.arrayContaining(['run-many', '-t', 'build', '-p', 'homepage']),
			{ stdio: 'inherit' }
		);
		expect(mocks.git).toHaveBeenCalledWith('push', '--atomic', 'origin', 'refs/tags/homepage@0.0.0');
		expect(mocks.appendFileSync).toHaveBeenCalledWith('output-file', 'homepage_tag=homepage@0.0.0\n');
		expect(mocks.appendFileSync).toHaveBeenCalledWith('summary-file', '### App versions\n\n- `homepage@0.0.0` at `head`\n');
	});

	it('removes local tags when a build fails', async () => {
		mocks.execFileSync.mockImplementation(() => {
			throw new Error('build failed');
		});

		await expect(releaseApps(true)).rejects.toThrow('build failed');

		expect(mocks.git).toHaveBeenCalledWith('tag', '-d', 'homepage@0.0.0');
		expect(mocks.git).not.toHaveBeenCalledWith('push', expect.anything());
	});

	it('skips applications already tagged at the current revision', async () => {
		mocks.appTags.mockImplementation((_app: string, ref?: string) => (ref ? ['homepage@1.0.0'] : ['homepage@1.0.0']));
		const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

		await releaseApps();

		expect(JSON.parse(String(log.mock.calls[0][0])).planned).toEqual([]);
	});

	it('plans relevant changes once and applies the result per application', async () => {
		const twoApps: ProjectGraph = {
			nodes: {
				homepage: { name: 'homepage', type: 'app', data: { root: 'apps/homepage', tags: ['release:app'] } },
				other: { name: 'other', type: 'app', data: { root: 'apps/other', tags: ['release:app'] } }
			},
			dependencies: { homepage: [], other: [] }
		};
		mocks.createProjectGraphAsync.mockResolvedValue(twoApps);
		mocks.readFileMapCache.mockReturnValue({ fileMap: { projectFileMap: { homepage: [], other: [] } } });
		mocks.appTags.mockImplementation((app: string) => [`${app}@1.0.0`]);
		mocks.git.mockImplementation((...args: string[]) => {
			const command = args.join(' ');
			if (command === 'rev-parse HEAD') return 'head';
			if (command === 'rev-parse --is-shallow-repository') return 'false';
			if (command.endsWith('@1.0.0^{commit}')) return 'base';
			if (command === 'rev-list --first-parent base..head') return 'commit';
			if (command === 'show -s --format=%P commit') return 'parent';
			if (command === 'show -s --format=%B commit') return 'feat: homepage capability';
			return '';
		});
		mocks.changedProductPaths.mockReturnValue(['apps/homepage/src/main.ts']);
		mocks.graphDependencies.mockImplementation((_graph: ProjectGraph, _files: unknown, app: string) => new Set([app]));
		mocks.projectTouched.mockImplementation(
			(_graph: ProjectGraph, dependencies: Set<string>, path: string) =>
				dependencies.has('homepage') && path === 'apps/homepage/src/main.ts'
		);
		mocks.changeBump.mockReturnValue('minor');
		const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

		await releaseApps();

		expect(mocks.appTags).toHaveBeenCalledWith('homepage', 'head');
		expect(mocks.graphDependencies).toHaveBeenCalled();
		expect(mocks.changedProductPaths).toHaveBeenCalledTimes(2);
		expect(mocks.projectTouched).toHaveBeenCalled();
		expect(mocks.git.mock.calls.map((call: string[]) => call.join(' '))).toContain('rev-list --first-parent base..head');
		expect(mocks.git.mock.calls.map((call: string[]) => call.join(' '))).toContain('show -s --format=%P commit');
		expect(mocks.changeBump).toHaveBeenCalled();
		expect(JSON.parse(String(log.mock.calls[0][0])).planned).toEqual([{ app: 'homepage', tag: 'homepage@1.1.0', bump: 'minor' }]);
	});

	it('rejects tags that exist only on unreachable history', async () => {
		mocks.appTags.mockImplementation((_app: string, ref?: string) => (ref ? [] : ['homepage@1.0.0']));
		mocks.spawnSync.mockReturnValue({ status: 1, stderr: '' });

		await expect(releaseApps()).rejects.toThrow('No reachable initial tag for homepage');
	});
});
