import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { onTestFinished, vi } from 'vitest';

function put(file: string, content: string) {
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, content);
}

// Scripts resolve paths relative to their caller. Vitest forks isolate the working directory.
export function workspace() {
	const original = process.cwd();
	const argv = process.argv;
	const directory = mkdtempSync(join(tmpdir(), 'platform-scripts-'));
	process.chdir(directory);
	onTestFinished(() => {
		process.chdir(original);
		process.argv = argv;
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		rmSync(directory, { recursive: true, force: true });
	});
	vi.spyOn(console, 'log').mockImplementation(() => undefined);
	async function run(load: () => Promise<unknown>, ...args: string[]) {
		vi.resetModules();
		process.argv = [argv[0], 'script.ts', ...args];
		await load();
	}
	return { directory, put, run, read: (file: string) => readFileSync(file, 'utf8') };
}
