/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { review } from './review.ts';

const cli = fileURLToPath(new URL('./review.ts', import.meta.url));
let cwd: string;

function git(...args: string[]): void {
	execFileSync('git', args, { cwd, stdio: 'pipe' });
}

function commit(message: string): void {
	git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false', 'commit', '-qm', message);
}

async function run(...args: string[]): Promise<string> {
	const previous = process.cwd();
	try {
		process.chdir(cwd);
		return readFileSync(await review(args), 'utf8');
	} finally {
		process.chdir(previous);
	}
}

function put(name: string, value: string): void {
	writeFileSync(join(cwd, name), value);
}

describe('local review report', () => {
	beforeEach(() => {
		cwd = mkdtempSync(join(tmpdir(), 'ai-review-'));
		git('init', '-q', '--initial-branch=fixture');
		put('.gitignore', 'tmp/\nnode_modules/\n');
		put('sample.ts', 'original\n');
		put('remove.ts', 'old\n');
		git('add', '.');
		commit('initial');
		mkdirSync(join(cwd, 'node_modules/nx/bin'), { recursive: true });
		put(
			'node_modules/nx/bin/nx.js',
			`
			if (process.argv[2] === 'run') {
				console.log('private diagnostic');
			console.log('  3:2  error  private diagnostic  no-console');
				process.exitCode = Number(process.argv[3].endsWith(':lint'));
			} else console.log(process.argv[3] === 'projects' ? '["demo"]' : '{"targets":{"lint":{},"test":{}}}');
		`
		);
	});

	afterEach(() => {
		rmSync(cwd, { recursive: true, force: true });
	});

	it('preserves both sides of a reversed staged change and deletions', async () => {
		put('sample.ts', 'staged\n');
		git('add', 'sample.ts');
		put('sample.ts', 'original\n');
		rmSync(join(cwd, 'remove.ts'));
		const report = await run();
		expect(report).toContain('+staged');
		expect(report).toContain('-staged');
		expect(report).toContain('-old');
	});

	it('shows staged and unstaged diffs under long paths', async () => {
		const dir = 'libs/shared/ui-theme/src/lib/components/forms/input';
		const path = dir + '/input.component.scss';
		mkdirSync(join(cwd, dir), { recursive: true });
		put(path, 'input { color: red; }\n');
		git('add', path);
		put(path, 'input { color: blue; }\n');
		const report = await run();
		expect(report).toContain('Staged  ' + path);
		expect(report).toContain('+input { color: red; }');
		expect(report).toContain('+input { color: blue; }');
	});

	it('keeps relative module paths visible and checks the rest of each line', async () => {
		const named = "import { DIALOG_DATA } from './dialog-tokens';";
		const barrel = "export * from './lib/components/navigation/top-navbar/top-navbar.component';";
		const opaque = 'x'.repeat(48);

		put(
			'sample.ts',
			[
				named,
				barrel,
				"import { password } from './dialog-tokens';",
				"export * from './secret/dialog-tokens';",
				"export * from './" + opaque + "';",
				named + ' // password = hidden',
				"const value = './dialog-tokens';"
			].join('\n')
		);

		put('new.ts', named);
		put('example.md', barrel);

		const report = await run('--include-untracked');

		expect(report).toContain('+' + named + '\n+' + barrel);
		expect(report).toContain('\n' + named + '\n');
		expect(report).not.toContain('\n' + barrel);
		expect(report).not.toContain(opaque);
		expect(report).not.toContain('hidden');
		expect(report).toContain('+[potentially sensitive line omitted]\n'.repeat(5));
	});

	it('filters long individual segments and opaque values in header-like hunk lines', async () => {
		const segment = 'x'.repeat(48);
		const opaque = 'abcd/'.repeat(10);
		put(segment + '.ts', 'hidden file');
		put('sample.ts', '++ b/' + opaque + '\n');
		git('add', '.');
		const report = await run();
		expect(report).not.toContain(segment);
		expect(report).not.toContain(opaque);
		expect(report).toContain('+[potentially sensitive line omitted]');
	});

	it('requires explicit consent for new text and excludes sensitive data', async () => {
		put('new file.ts', 'visible sample');
		put('.env.local', 'excluded value');
		put('config.json', 'excluded value');
		put('sample.ts', 'password = "excluded value"');
		put('mail.ts', 'person@domain.invalid excluded value');
		put('snapshot.ts', 'x'.repeat(48) + ' excluded value');
		put('binary.ts', 'binary\0excluded value');
		expect(await run()).not.toContain('visible sample');
		const report = await run('--include-untracked');
		expect(report).toContain('visible sample');
		expect(report).not.toContain('excluded value');
		expect(report).not.toContain('.env.local');
	});

	it('preserves diff prefixes and surrounding code when masking lines', async () => {
		put('sample.ts', 'before\ncookie = "hidden context"\ntoken = "hidden old"\nafter\n');
		git('add', 'sample.ts');
		commit('prepare fixture');

		put('sample.ts', 'before\ncookie = "hidden context"\ntoken = "hidden new"\nafter\n');

		const report = await run();
		const marker = '[potentially sensitive line omitted]';

		expect(report).toContain([' before', ' ' + marker, '-' + marker, '+' + marker, ' after'].join('\n'));
		expect(report).not.toContain('hidden');
	});

	it('masks complete PEM blocks and individual lines in untracked files', async () => {
		put('new.ts', 'before\n-----BEGIN PRIVATE KEY-----\nhidden\n-----END PRIVATE KEY-----\npassword = "hidden"\nafter\n');

		const report = await run('--include-untracked');

		expect(report).toContain('before\n' + '[potentially sensitive line omitted]\n'.repeat(4) + 'after');
		expect(report).not.toContain('hidden');
	});

	it('masks paired inline PEM markers without hiding surrounding code', async () => {
		put('sample.ts', 'before\nconst value = "-----BEGIN PRIVATE KEY-----\\nhidden\\n-----END PRIVATE KEY-----";\nafter\n');

		const report = await run();

		expect(report).toContain('+before\n+[potentially sensitive line omitted]\n+after');
		expect(report).not.toContain('hidden');
	});

	const incompletePem = ['BEGIN', 'END'].map((marker) => '-----' + marker + ' PRIVATE KEY-----');
	const yamlCases = ['|', '| # comment', '>2-', '|-2 # comment'].map((indicator) => 'secret: ' + indicator);
	const incompleteValues = [...incompletePem, 'password =', ...yamlCases];

	it.each(incompleteValues)('omits ambiguous multiline content for %s', async (line) => {
		put('sample.ts', line + '\nhidden\n');

		const report = await run();

		expect(report).toContain('[potentially sensitive content omitted]');
		expect(report).not.toContain('hidden');
	});

	it('records check failures without forwarding raw output', async () => {
		put('sample.ts', 'updated');
		const report = await run('--lint', '--test');
		expect(report).toContain('demo:lint — failed');
		expect(report).toContain('no-console at 3:2');
		expect(report).toContain('demo:test — passed');
		expect(report).not.toContain('private diagnostic');
	});

	it('handles a clean checkout', async () => {
		expect(await run()).toContain('No included changes.');
	});

	it('refuses non-ignored output', async () => {
		put('.gitignore', 'node_modules/\n');
		await expect(run()).rejects.toThrow('Output must be ignored.');
	});

	it('shows progress on stderr and keeps stdout machine-readable', () => {
		put('sample.ts', 'updated');
		put(
			'node_modules/nx/bin/nx.js',
			`
		if (process.argv[2] === 'show') {
			const projects = {
				'--with-target=lint': ['demo', 'other'],
				'--with-target=test': ['demo'],
				'--with-target=test-storybook': ['ui-storybook']
			};

			const target = process.argv.find(arg => arg.startsWith('--with-target='));
			console.log(JSON.stringify(target ? projects[target] ?? [] : ['demo', 'other', 'ui-storybook']));
		} else if (process.argv.includes('--skip-nx-cache')) {
			process.exitCode = 1;
		}
	`
		);

		const result = spawnSync(process.execPath, [cli, '--lint', '--test'], {
			cwd,
			encoding: 'utf8'
		});

		expect(result.status).toBe(0);
		expect(result.stderr).toContain('Fertig 4/4');
		expect(result.stderr).toContain('ui-storybook:test-storybook OK');
		expect(result.stderr).toContain('Bericht fertig');

		const report = readFileSync(join(cwd, result.stdout.trim()), 'utf8');

		expect(report).toContain('demo:test — passed');
		expect(report).toContain('other:test — no target');
		expect(report).toContain('ui-storybook:test-storybook — passed');
		expect(report).not.toContain(':test-storybook — no target');
		expect(report).not.toContain('[ai:review]');
	});

	it('runs both test targets once, serially and without the Nx cache', () => {
		put('sample.ts', 'updated');
		put(
			'node_modules/nx/bin/nx.js',
			`
		if (process.argv[2] === 'show') {
			console.log('["demo"]');
		} else if (process.argv[2] === 'run') {
			require('node:fs').appendFileSync('node_modules/runs.log', process.argv[3] + '\\n');

			if (!process.argv.includes('--skip-nx-cache')) process.exitCode = 1;
		}
	`
		);

		const result = spawnSync(process.execPath, [cli, '--test', '--serial', '--fresh'], {
			cwd,
			encoding: 'utf8'
		});

		expect(result.status).toBe(0);
		expect(result.stderr.match(/(?:Start|Fertig) \d+\/\d+/g)).toEqual(['Start 1/2', 'Fertig 1/2', 'Start 2/2', 'Fertig 2/2']);

		const runs = readFileSync(join(cwd, 'node_modules/runs.log'), 'utf8');
		expect(runs.trim().split('\n').sort()).toEqual(['demo:test', 'demo:test-storybook']);

		const report = readFileSync(join(cwd, result.stdout.trim()), 'utf8');

		expect(report).toContain('demo:test — passed');
		expect(report).toContain('demo:test-storybook — passed');
	});

	it.each([
		{ scenario: 'disabled', calls: [], lines: [] },
		{ scenario: 'unavailable', calls: ['show'], lines: [] },
		{
			scenario: 'lookup failure',
			calls: ['show'],
			lines: ['- test-storybook: target lookup failed. Checks skipped.']
		},
		{
			scenario: 'run failure',
			calls: ['show', 'run'],
			lines: ['- demo:test-storybook — failed or unavailable (see local Nx run)']
		}
	])('handles Storybook checks ($scenario)', async ({ scenario, calls, lines }) => {
		put('sample.ts', 'updated');
		put(
			'node_modules/nx/bin/nx.js',
			`
		const scenario = ${JSON.stringify(scenario)};
		const args = process.argv.slice(2);
		const lookup = args.includes('--with-target=test-storybook');
		const story = args[1] === 'demo:test-storybook';

		if (lookup || story) {
			require('node:fs').appendFileSync('node_modules/storybook.log', args[0] + '\\n');
		}

		if (lookup && scenario === 'lookup failure') {
			process.exitCode = 1;
		} else if (args[0] === 'show') {
			console.log(lookup && scenario === 'unavailable' ? '[]' : '["demo"]');
		} else if (story) {
			console.log('private diagnostic');
			process.exitCode = 1;
		}
	`
		);
		put('node_modules/storybook.log', '');

		const options = scenario === 'disabled' ? [] : ['--test'];
		const report = await run(...options, '--typecheck', '--serial');
		const log = readFileSync(join(cwd, 'node_modules/storybook.log'), 'utf8');

		expect(log.split('\n').filter(Boolean)).toEqual(calls);
		expect(report.split('\n').filter((line) => line.startsWith('- ') && line.includes('test-storybook'))).toEqual(lines);
		expect(report).toContain('demo:typecheck — passed');
		expect(report).not.toContain('private diagnostic');
		expect(report.includes('demo:test — passed')).toBe(scenario !== 'disabled');
	});

	it.each(['main', 'origin/main'])('includes committed changes since the merge base with %s', async (base) => {
		git('switch', '-c', 'feature');
		put('sample.ts', 'committed\n');
		git('add', 'sample.ts');
		commit('feature');

		git('switch', 'fixture');
		put('upstream.ts', 'upstream\n');
		git('add', 'upstream.ts');
		commit('upstream');

		git('switch', 'feature');
		git('branch', 'main', base === 'main' ? 'fixture' : 'HEAD');

		if (base === 'origin/main') {
			git('update-ref', 'refs/remotes/origin/main', 'fixture');
		}

		const report = await run('--test');

		expect(report).toContain('Base: `' + base + '`');
		expect(report).toContain('Committed  sample.ts');
		expect(report).toContain('+committed');
		expect(report).not.toContain('upstream.ts');
		expect(report).toContain('demo:test — passed');
	});

	it('reports missing base refs and keeps working tree changes', async () => {
		put('sample.ts', 'local\n');

		const report = await run();

		expect(report).toContain('Base unavailable. Committed changes excluded.');
		expect(report).toContain('Unstaged  sample.ts');
		expect(report).toContain('+local');
	});
});
