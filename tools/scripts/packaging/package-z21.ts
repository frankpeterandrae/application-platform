/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
if (args.length !== 0 && args.length !== 2) {
	throw new Error('Usage: node tools/scripts/packaging/package-z21.ts [ui-checkout server-checkout]');
}
const [uiRoot = '.', serverRoot = '.'] = args;
if (!args.length) {
	execFileSync(
		process.execPath,
		[fileURLToPath(import.meta.resolve('nx/bin/nx.js')), 'run-many', '-t', 'build', '-p', 'z21-ui', 'z21-server'],
		{
			stdio: 'inherit'
		}
	);
}

const ui = join(uiRoot, 'dist/apps/z21-ui/browser');
const server = join(serverRoot, 'dist/apps/z21-server');
const config = join(serverRoot, 'apps/z21-server/config.json');
if (!existsSync(join(ui, 'version.json')) || !existsSync(join(server, 'version.json'))) {
	throw new Error('Build metadata is missing from the Z21 components');
}

rmSync('release', { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
mkdirSync('release', { recursive: true });
cpSync(ui, 'release/public', { recursive: true });
cpSync(server, 'release/server', { recursive: true });
if (existsSync(config)) cpSync(config, 'release/config.json');
console.log('Z21 package ready in release/');
