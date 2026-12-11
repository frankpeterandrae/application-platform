import type { ProjectGraph } from '@nx/devkit';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it, onTestFinished } from 'vitest';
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
	const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
	const run = (command: string, ...args: string[]) => execFileSync(command, args, { cwd, env, encoding: 'utf8' }).trim();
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
		const metadata = JSON.parse(readFileSync(join(cwd, 'tmp/versioning/sample/version.json'), 'utf8'));
		const key = cli('--cache-key');
		const [state] = JSON.parse(key);
		const commit = git('rev-parse', 'HEAD');
		expect(metadata).toMatchObject({ app: 'sample', commit });
		expect(state.commit).toBe(commit);
		expect(Boolean(state.dirty)).toBe(metadata.version.includes('.dirty.'));
		if (state.dirty) {
			expect(state.dirty).toMatch(/^[a-f0-9]{64}$/);
			expect(metadata.version).toBe('0.14.0-dev+g' + commit + '.dirty.' + state.dirty);
		}
		return { metadata, key };
	};
	return { git, write, identity, remove: (file: string) => rmSync(join(cwd, file)) };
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
				expect(JSON.parse(clean.key)[0]).toEqual({ commit: clean.metadata.commit });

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
		expect(JSON.parse(next.key)[0]).toEqual({ commit: sha });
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
});
