/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import type { ProjectGraph } from '@nx/devkit';
import type { FileMapCache } from '@nx/devkit/internal';
import { describe, expect, it, onTestFinished } from 'vitest';

import { appTags, buildVersion, nextVersion, parseVersion, sourceState, workingTreeChanges } from './git-version';
import { planApplication, supersedingTag } from './release-apps';
import { changeBump, changedProductPaths, graphDependencies, projectTouched } from './release-impact';

describe('application tags', () => {
	it('accepts canonical stable SemVer and ignores legacy date markers', () => {
		expect(parseVersion('1.10.2')).toEqual([1, 10, 2]);
		expect(parseVersion('2026.11.28+1')).toBeUndefined();
		expect(parseVersion('1.01.0')).toBeUndefined();
		expect(parseVersion('1.2.3-dev')).toBeUndefined();
		expect(nextVersion('1.10.2', 'minor')).toBe('1.11.0');
	});

	it('selects the highest reachable stable application tag', () => {
		const { git, write, identity } = repository(false);
		const sha = git('rev-parse', 'HEAD');
		expect(identity().metadata.version).toBe('0.0.0-dev+g' + sha);

		git('tag', 'sample@0.14.0');
		git('tag', 'sample@2026.11.28+1');
		expect(identity().metadata.version).toBe('0.14.0');

		git('switch', '-c', 'other');
		write(source, 'other');
		git('commit', '-am', 'fix: unrelated branch');
		git('tag', 'sample@1.0.0');
		git('switch', 'main');
		expect(identity().metadata.version).toBe('0.14.0');
	}, 15_000);
});

const source = 'apps/sample/src/main.ts';
const story = 'libs/group/nested/src/example.stories.ts';
const docs = 'apps/sample/docs/example.mdx';

function repository(tagged = true) {
	const cwd = mkdtempSync(join(tmpdir(), 'app-versioning-'));
	onTestFinished(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));

	// Git hooks can export paths pointing at the caller's repository.
	const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(GIT_|NX_|VITEST)/.test(name)));
	const run = (command: string, ...args: string[]) => execFileSync(command, args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();
	const git = (...args: string[]) => run('git', ...args);
	const write = (file: string, content: string) => {
		mkdirSync(dirname(join(cwd, file)), { recursive: true });
		writeFileSync(join(cwd, file), content);
	};

	git('init', '-b', 'main');
	git('config', 'user.name', 'Versioning Test');
	git('config', 'user.email', 'versioning@example.invalid');
	git('config', 'core.autocrlf', 'false');
	git('config', 'commit.gpgSign', 'false');
	git('config', 'tag.gpgSign', 'false');
	write('.gitignore', 'tmp/\n');
	for (const file of [source, story, docs]) write(file, 'original');
	git('add', '.');
	git('commit', '-m', 'feat: first');
	if (tagged) git('tag', 'sample@0.14.0');

	const command = resolve('tools/versioning/build-metadata.ts');
	const tsx = pathToFileURL(require.resolve('tsx')).href;
	const cli = (arg: string) => run(process.execPath, '--import', tsx, command, arg);
	const identity = () => {
		cli('sample');
		const key = readFileSync(join(cwd, 'tmp/versioning/sample/version.json'), 'utf8');
		const metadata = JSON.parse(key);
		const dirty = metadata.version.split('.dirty.')[1];
		const commit = git('rev-parse', 'HEAD');
		expect(metadata).toMatchObject({ app: 'sample', commit });
		if (dirty) {
			expect(dirty).toMatch(/^[a-f0-9]{64}$/);
			expect(metadata.version).toBe('0.14.0-dev+g' + commit + '.dirty.' + dirty);
		}
		return { metadata, key };
	};
	return { cwd, env, run, git, write, identity, remove: (file: string) => rmSync(join(cwd, file)) };
}

describe('local build identity', () => {
	describe.each([
		{ file: story, added: 'apps/other/src/new.stories.ts' },
		{ file: docs, added: 'libs/other/nested/docs/new.mdx' }
	])('$file', ({ file, added }) => {
		it.each(['edit', 'add', 'delete', 'rename', 'stage'])(
			'ignores a local %s',
			(action) => {
				const { git, write, remove, identity } = repository();
				const clean = identity();
				expect(clean.metadata.version).toBe('0.14.0');
				expect(clean.metadata.commit).toBe(git('rev-parse', 'HEAD'));

				switch (action) {
					case 'edit':
						write(file, 'edited');
						break;
					case 'add':
						write(added, 'new');
						break;
					case 'delete':
						remove(file);
						break;
					case 'rename':
						git('mv', file, file.replace('example', 'renamed'));
						break;
					case 'stage':
						write(file, 'staged');
						git('add', file);
						break;
				}

				expect(git('status', '--porcelain')).not.toBe('');
				expect(identity()).toEqual(clean);
			},
			15_000
		);
	});

	it.each([
		[story, 'libs/group/nested/src/example.ts'],
		[source, 'apps/sample/src/main.stories.ts']
	])(
		'detects a rename from %s to %s',
		(from, to) => {
			const { git, identity } = repository();
			const clean = identity();
			git('mv', from, to);
			const changed = identity();
			expect(changed.metadata.version).toContain('.dirty.');
			expect(changed.key).not.toBe(clean.key);
		},
		15_000
	);

	it('hashes only the productive content in a mixed working tree', () => {
		const { write, identity } = repository();
		write(source, 'first edit');
		const first = identity();
		expect(first.metadata.version).toContain('.dirty.');
		write(story, 'edited');
		write(docs, 'edited');
		write('libs/other/new.stories.ts', 'new');
		write('apps/other/new.mdx', 'new');
		expect(identity()).toEqual(first);

		write(source, 'second edit');
		const second = identity();
		expect(second.metadata.version).not.toBe(first.metadata.version);
		expect(second.key).not.toBe(first.key);
	}, 15_000);

	it('includes the full new HEAD even for a story-only commit', () => {
		const { git, write, identity } = repository();
		const clean = identity();
		write(story, 'changed');
		git('commit', '-am', 'docs: update example');
		const next = identity();
		const sha = git('rev-parse', 'HEAD');
		expect(next.metadata.version).toBe('0.14.0-dev+g' + sha);
		expect(next.metadata.commit).toBe(sha);
		expect(next.key).not.toBe(clean.key);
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

	it('tracks package, project configuration, and copyright-only changes', () => {
		const { cwd, git, write } = repository();
		const originalCwd = process.cwd();
		try {
			process.chdir(cwd);
			write('package.json', JSON.stringify({ dependencies: { before: '1' }, optionalDependencies: { optional: '1' } }));
			git('add', 'package.json');
			git('commit', '-m', 'chore: add package manifest');
			const base = git('rev-parse', 'HEAD');
			write(
				'apps/sample/project.json',
				JSON.stringify({
					targets: { build: { options: { command: 'build' } }, test: { options: { command: 'test' } } },
					metadata: { assets: [{ input: 'manual', glob: '**/*.mdx', output: 'guide', consumers: ['application'] }] }
				})
			);
			git('add', '.');
			git('commit', '-m', 'chore: configure product');
			const configured = git('rev-parse', 'HEAD');

			write('package.json', JSON.stringify({ dependencies: { added: '1' }, peerDependencies: { peer: '2' } }));
			git('add', 'package.json');
			git('commit', '-m', 'chore: change package dependencies');
			const packageChanged = git('rev-parse', 'HEAD');
			expect(changedProductPaths(configured, packageChanged)).toEqual(
				expect.arrayContaining(['package.json', 'npm:before', 'npm:added', 'npm:optional', 'npm:peer'])
			);

			write(
				'apps/sample/project.json',
				JSON.stringify({
					targets: { build: { options: { command: 'build' } }, test: { options: { command: 'test --changed' } } },
					metadata: { assets: [{ input: 'manual', glob: '**/*.mdx', output: 'guide', consumers: ['application'] }] }
				})
			);
			git('add', '.');
			git('commit', '-m', 'test: update test command');
			const testConfig = git('rev-parse', 'HEAD');
			expect(changedProductPaths(packageChanged, testConfig)).not.toContain('apps/sample/project.json');

			write(
				'apps/sample/project.json',
				JSON.stringify({
					targets: { build: { options: { command: 'build:production' } }, test: { options: { command: 'test --changed' } } },
					metadata: { assets: [{ input: 'manual', glob: '**/*.mdx', output: 'guide', consumers: ['application'] }] }
				})
			);
			git('add', '.');
			git('commit', '-m', 'feat: change build command');
			expect(changedProductPaths(testConfig, 'HEAD')).toContain('apps/sample/project.json');

			write(source, '/* Copyright 2026 */\noriginal');
			git('add', source);
			git('commit', '-m', 'chore: update copyright');
			expect(changedProductPaths('HEAD^', 'HEAD')).not.toContain(source);
			expect(changedProductPaths(base, 'HEAD')).not.toContain(source);
		} finally {
			process.chdir(originalCwd);
		}
	}, 15_000);

	it('follows imported, implicit, and asset dependencies while matching build scripts', () => {
		const assetGraph: ProjectGraph = {
			nodes: {
				app: {
					name: 'app',
					type: 'app',
					data: {
						root: 'apps/app',
						metadata: { assets: [{ input: 'libs/assets/public', glob: '**/*', output: 'assets' }] },
						targets: { build: { options: { commands: [{ command: 'node ./tools/build-assets.ts' }] } } }
					}
				},
				assets: { name: 'assets', type: 'lib', data: { root: 'libs/assets' } },
				helper: { name: 'helper', type: 'lib', data: { root: 'libs/helper' } },
				testHelper: { name: 'testHelper', type: 'lib', data: { root: 'libs/test-helper' } }
			},
			dependencies: {
				app: [{ source: 'app', target: 'testHelper', type: 'implicit' }],
				assets: [],
				helper: [],
				testHelper: []
			}
		};
		const assetFiles: FileMapCache['fileMap']['projectFileMap'] = {
			app: [{ file: 'apps/app/src/main.ts', hash: '', deps: ['helper'] }],
			assets: [],
			helper: [],
			testHelper: []
		};
		const closure = graphDependencies(assetGraph, assetFiles, 'app');

		expect(closure).toEqual(new Set(['app', 'assets', 'helper', 'testHelper']));
		expect(projectTouched(assetGraph, new Set([...closure, 'npm:helper']), 'npm:helper')).toBe(true);
		expect(projectTouched(assetGraph, closure, 'libs/assets/public/image.svg')).toBe(true);
		expect(projectTouched(assetGraph, closure, 'tools/build-assets.ts')).toBe(true);
		expect(projectTouched(assetGraph, closure, 'tools/unrelated.ts')).toBe(false);
		expect(projectTouched(assetGraph, closure, 'docs/readme.md')).toBe(false);
	});
});

describe('release planning and git identity', () => {
	const graph: ProjectGraph = {
		nodes: { sample: { name: 'sample', type: 'app', data: { root: 'apps/sample' } } },
		dependencies: { sample: [] }
	};

	it('plans an initial tag and a feature bump from relevant commits', () => {
		const initial = repository(false);
		const originalCwd = process.cwd();
		try {
			process.chdir(initial.cwd);
			const head = initial.git('rev-parse', 'HEAD');
			expect(planApplication('sample', head, graph, {}, changedProductPaths)).toEqual({
				planned: { app: 'sample', tag: 'sample@0.0.0', bump: 'none' }
			});
		} finally {
			process.chdir(originalCwd);
		}

		const fixture = repository();
		try {
			process.chdir(fixture.cwd);
			const base = fixture.git('rev-parse', 'HEAD');
			fixture.write(source, 'feature');
			fixture.git('commit', '-am', 'feat: add capability');
			const head = fixture.git('rev-parse', 'HEAD');
			expect(planApplication('sample', head, graph, {}, changedProductPaths)).toEqual({
				planned: { app: 'sample', tag: 'sample@0.15.0', bump: 'minor' }
			});
			expect(supersedingTag([], 'sample@0.14.0', base)).toBeUndefined();
		} finally {
			process.chdir(originalCwd);
		}
	}, 15_000);

	it('ignores non-product changes and skips a checkout superseded by a newer tag', () => {
		const { cwd, git, write } = repository();
		const originalCwd = process.cwd();
		try {
			process.chdir(cwd);
			const head = git('rev-parse', 'HEAD');
			write(story, 'changed');
			git('commit', '-am', 'docs: story update');
			const changedHead = git('rev-parse', 'HEAD');
			expect(planApplication('sample', changedHead, graph, {}, changedProductPaths)).toEqual({});

			git('switch', '-c', 'future');
			write(source, 'future');
			git('commit', '-am', 'fix: future change');
			git('tag', 'sample@0.15.0');
			git('switch', 'main');
			expect(supersedingTag(['sample@0.15.0', 'sample@0.14.0'], 'sample@0.14.0', changedHead)).toBe('sample@0.15.0');
			expect(planApplication('sample', changedHead, graph, {}, changedProductPaths)).toEqual({});
			expect(head).not.toBe(changedHead);
		} finally {
			process.chdir(originalCwd);
		}
	}, 15_000);

	it('uses product changes in a merged feature branch', () => {
		const { cwd, git, write } = repository();
		const originalCwd = process.cwd();
		try {
			process.chdir(cwd);
			git('switch', '-c', 'feature');
			write(source, 'feature branch');
			git('commit', '-am', 'feat: add branch capability');
			git('switch', 'main');
			git('merge', '--no-ff', 'feature', '-m', 'Merge feature');
			const head = git('rev-parse', 'HEAD');

			expect(planApplication('sample', head, graph, {}, changedProductPaths)).toEqual({
				planned: { app: 'sample', tag: 'sample@0.15.0', bump: 'minor' }
			});
		} finally {
			process.chdir(originalCwd);
		}
	}, 15_000);

	it('hashes relevant working-tree content and excludes documentation-only edits', async () => {
		const { cwd, git, write } = repository();
		const originalCwd = process.cwd();
		try {
			process.chdir(cwd);
			const clean = await sourceState('sample');
			expect(clean).toEqual({ commit: git('rev-parse', 'HEAD') });
			expect(appTags('sample')).toEqual(['sample@0.14.0']);
			git('tag', 'sample@legacy');
			expect(appTags('sample')).toEqual(['sample@0.14.0']);

			write(story, 'story edit');
			expect(await sourceState('sample')).toEqual(clean);
			write(source, 'source edit');
			const dirty = await sourceState('sample');
			expect(dirty.dirty).toMatch(/^[a-f0-9]{64}$/);
			expect(await sourceState('sample')).toEqual(dirty);
			expect((await buildVersion('sample')).version).toContain('.dirty.');
			expect(workingTreeChanges()).not.toHaveLength(0);
			write(source, 'different source edit');
			expect((await sourceState('sample')).dirty).not.toBe(dirty.dirty);
		} finally {
			process.chdir(originalCwd);
		}
	}, 15_000);
});

describe('versioned application builds', () => {
	it('uses the emitted metadata for real Nx cache hits and release decisions', () => {
		const { cwd, env, run, git, write, remove } = repository(false);
		Object.assign(env, {
			NX_DAEMON: 'false',
			NX_ISOLATE_PLUGINS: 'false',
			NX_NO_CLOUD: 'true',
			NX_TUI: 'false',
			NX_WORKSPACE_ROOT_PATH: cwd
		});
		write('.gitignore', 'node_modules/\ntmp/\ndist/\n.nx/\n');
		symlinkSync(realpathSync('node_modules'), join(cwd, 'node_modules'), 'junction');
		for (const file of ['tools/versioning', 'tools/nx-plugins/storybook/src/product-files.ts'])
			cpSync(file, join(cwd, file), { recursive: true });
		const { namedInputs, targetDefaults } = JSON.parse(readFileSync('nx.json', 'utf8'));
		write('package.json', JSON.stringify({ name: 'fixture', private: true }));
		write('nx.json', JSON.stringify({ namedInputs, targetDefaults: { 'version-metadata': targetDefaults['version-metadata'] } }));
		write(
			'apps/sample/project.json',
			JSON.stringify({
				name: 'sample',
				projectType: 'application',
				tags: ['release:app'],
				implicitDependencies: ['middle'],
				targets: {
					'version-metadata': {
						executor: 'nx:run-commands',
						cache: false,
						options: { command: 'node --import tsx tools/versioning/build-metadata.ts sample' }
					},
					build: {
						executor: 'nx:run-commands',
						cache: true,
						dependsOn: ['version-metadata'],
						inputs: ['production', '^production', 'versionedBuild'],
						outputs: ['{workspaceRoot}/dist/sample'],
						options: { command: 'node copy.cjs' }
					}
				}
			})
		);
		write('apps/other/project.json', JSON.stringify({ name: 'other', projectType: 'application' }));
		write('libs/middle/project.json', JSON.stringify({ name: 'middle', projectType: 'library', implicitDependencies: ['leaf'] }));
		const declare = (output: string) =>
			write(
				'libs/leaf/project.json',
				JSON.stringify({
					name: 'leaf',
					projectType: 'library',
					metadata: { assets: [{ input: '{projectRoot}/manual', glob: '**/*.mdx', output }] }
				})
			);
		declare('guide');
		const manual = 'libs/leaf/manual/file.mdx';
		write(manual, 'first');
		write(
			'copy.cjs',
			`
			const fs = require('node:fs');
			fs.mkdirSync('dist/sample',{recursive:true});
			fs.copyFileSync('tmp/versioning/sample/version.json','dist/sample/version.json');
			fs.copyFileSync('${manual}','dist/sample/file.mdx');
			fs.appendFileSync('tmp/count','x');
		`
		);
		git('add', '.');
		git('commit', '-m', 'feat: sample');

		const release = (flag: string) => run(process.execPath, '--import', 'tsx', 'tools/versioning/release-apps.ts', flag);

		expect(JSON.parse(release('--dry-run')).planned).toEqual([{ app: 'sample', tag: 'sample@0.0.0', bump: 'none' }]);

		git('tag', 'sample@1.2.3');
		const read = (file: string) => readFileSync(join(cwd, file), 'utf8');
		const build = (runs: number) => {
			rmSync(join(cwd, 'dist'), { recursive: true, force: true });
			run(process.execPath, require.resolve('nx/bin/nx.js'), 'build', 'sample', '--output-style=static');
			expect(read('tmp/count')).toHaveLength(runs);
			expect(read('dist/sample/version.json')).toBe(read('tmp/versioning/sample/version.json'));
			expect(read('dist/sample/file.mdx')).toBe(read(manual));
			return JSON.parse(read('dist/sample/version.json')).version;
		};
		expect(build(1)).toBe('1.2.3');
		git('config', 'status.showUntrackedFiles', 'no');
		write('libs/leaf/new.mdx', 'docs');
		expect(() => release('--apply')).toThrow(/Tagging requires a clean checkout/);
		write('libs/leaf/new.stories.ts', 'story');
		write('apps/other/new.ts', 'unrelated');
		git('tag', 'other@2.0.0');
		expect(build(1)).toBe('1.2.3');
		write(manual, 'second');
		expect(build(2)).toContain('.dirty.');
		write(manual, 'first');
		expect(build(2)).toBe('1.2.3');
		for (const path of ['libs/leaf/new.mdx', 'libs/leaf/new.stories.ts', 'apps/other/new.ts']) remove(path);
		git('tag', 'sample@1.2.4');
		expect(build(3)).toBe('1.2.4');
		write(manual, 'third');
		git('commit', '-am', 'fix: manual');
		expect(JSON.parse(release('--dry-run')).planned).toEqual([{ app: 'sample', tag: 'sample@1.2.5', bump: 'patch' }]);
		git('tag', 'sample@1.2.5');
		declare('new-guide');
		git('commit', '-am', 'fix: destination');
		expect(JSON.parse(release('--dry-run')).planned).toEqual([{ app: 'sample', tag: 'sample@1.2.6', bump: 'patch' }]);
	}, 60000);
});
