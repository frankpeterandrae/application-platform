import type { ProjectGraph } from '@nx/devkit';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { nextVersion, parseVersion } from './git-version';
import { changeBump, graphDependencies, projectTouched } from './release-impact';

describe('application tags', () => {
	it('accepts canonical stable SemVer and ignores legacy date markers', () => {
		expect(parseVersion('1.10.2')).toEqual([1, 10, 2]);
		expect(parseVersion('2026.11.28+1')).toBeUndefined();
		expect(parseVersion('1.01.0')).toBeUndefined();
		expect(parseVersion('1.2.3-dev')).toBeUndefined();
		expect(nextVersion('1.10.2', 'minor')).toBe('1.11.0');
	});

	it('builds from reachable per-app tags and identifies dirty input contents', () => {
		const cwd = mkdtempSync(join(tmpdir(), 'app-versioning-'));
		const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
		const command = resolve('tools/versioning/build-metadata.ts');
		const tsx = pathToFileURL(require.resolve('tsx')).href;
		const metadata = () => {
			execFileSync(process.execPath, ['--import', tsx, command, 'demo'], { cwd });
			return JSON.parse(readFileSync(join(cwd, 'tmp/versioning/demo/version.json'), 'utf8'));
		};

		try {
			git('init', '-b', 'main');
			git('config', 'user.name', 'Versioning Test');
			git('config', 'user.email', 'versioning@example.invalid');
			writeFileSync(join(cwd, '.gitignore'), 'tmp/\n');
			writeFileSync(join(cwd, 'app.txt'), 'first');
			git('add', '.');
			git('commit', '-m', 'feat: first');
			const sha = git('rev-parse', 'HEAD');
			expect(metadata().version).toBe('0.0.0-dev+g' + sha);

			git('tag', 'demo@0.14.0');
			git('tag', 'demo@2026.11.28+1');
			expect(metadata()).toEqual({ app: 'demo', commit: sha, version: '0.14.0' });

			writeFileSync(join(cwd, 'app.txt'), 'edit one');
			const firstEdit = metadata().version;
			writeFileSync(join(cwd, 'app.txt'), 'edit two');
			expect(firstEdit).toContain('0.14.0-dev+g' + sha + '.dirty.');
			expect(metadata().version).not.toBe(firstEdit);

			git('switch', '-c', 'other');
			git('commit', '-am', 'fix: unrelated branch');
			git('tag', 'demo@1.0.0');
			git('switch', 'main');
			expect(metadata().version).toBe('0.14.0');
			git('commit', '--allow-empty', '-m', 'ci: next commit');
			expect(metadata().version).toBe('0.14.0-dev+g' + git('rev-parse', 'HEAD'));
		} finally {
			rmSync(cwd, { recursive: true, force: true });
		}
	}, 15_000);
});

describe('release impact', () => {
	const graph: ProjectGraph = {
		nodes: {
			ui: { name: 'ui', type: 'app', data: { root: 'apps/ui' } },
			server: { name: 'server', type: 'app', data: { root: 'apps/server' } },
			shared: { name: 'shared', type: 'lib', data: { root: 'libs/shared' } },
			helper: { name: 'helper', type: 'lib', data: { root: 'libs/helper' } }
		},
		dependencies: { ui: [{ source: 'ui', target: 'helper', type: 'static' }] }
	};
	const dependencies = graphDependencies(
		graph,
		{
			ui: [
				{ file: 'apps/ui/src/main.ts', hash: '', deps: ['shared'] },
				{ file: 'apps/ui/src/main.spec.ts', hash: '', deps: ['helper'] }
			]
		},
		'ui'
	);

	it('follows productive library imports and excludes test-only edges', () => {
		expect(projectTouched(graph, dependencies, 'libs/shared/src/index.ts')).toBe(true);
		expect(projectTouched(graph, dependencies, 'libs/helper/src/index.ts')).toBe(false);
		expect(projectTouched(graph, dependencies, 'apps/server/src/main.ts')).toBe(false);
	});

	it('uses the highest applicable bump for a mixed squash commit', () => {
		expect(changeBump('feat(server)!: API\n\n* fix(shared): runtime fix', graph, dependencies)).toBe('patch');
		expect(changeBump('fix(ui): compatibility\n\nBREAKING CHANGE: new contract', graph, dependencies)).toBe('major');
		expect(changeBump('feat(shared): UI capability', graph, dependencies)).toBe('minor');
	});
});
