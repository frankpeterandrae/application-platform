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
		git('init', '-q');
		put('.gitignore', 'tmp/\nnode_modules/\n');
		put('sample.ts', 'original\n');
		put('remove.ts', 'old\n');
		git('add', '.');
		git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false', 'commit', '-qm', 'initial');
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

	it('filters long individual segments and opaque values in header-like hunk lines', async () => {
		const segment = 'x'.repeat(48);
		const opaque = 'abcd/'.repeat(10);
		put(segment + '.ts', 'hidden file');
		put('sample.ts', '++ b/' + opaque + '\n');
		git('add', '.');
		const report = await run();
		expect(report).not.toContain(segment);
		expect(report).not.toContain(opaque);
		expect(report).toContain('[potentially sensitive content omitted]');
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
				console.log(process.argv.includes('--with-target=test') ? '["demo"]' : '["demo","other"]');
			} else if (process.argv.includes('--skip-nx-cache')) process.exitCode = 1;
		`
		);
		const result = spawnSync(process.execPath, [cli, '--lint', '--test'], { cwd, encoding: 'utf8' });
		expect(result.status).toBe(0);
		expect(result.stderr).toContain('Fertig 3/3');
		expect(result.stderr).toContain('Bericht fertig');
		const report = readFileSync(join(cwd, result.stdout.trim()), 'utf8');
		expect(report).toContain('demo:test — passed');
		expect(report).toContain('other:test — no target');
		expect(report).not.toContain('Fertig 3/3');
	});

	it('supports explicit uncached serial runs', async () => {
		put('sample.ts', 'updated');
		put(
			'node_modules/nx/bin/nx.js',
			`
			if (process.argv[2] === 'show') console.log('["demo"]');
			else if (!process.argv.includes('--skip-nx-cache')) process.exitCode = 1;
		`
		);
		expect(await run('--test', '--serial', '--fresh')).toContain('demo:test — passed');
	});
});
