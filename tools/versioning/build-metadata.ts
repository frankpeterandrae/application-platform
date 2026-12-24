import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildVersion } from './git-version';

export async function buildMetadata(): Promise<void> {
	const [app] = process.argv.slice(2);
	if (!app || !/^[a-z0-9][a-z0-9-]*$/.test(app)) throw new Error('Expected an Nx application name');
	const output = join('tmp', 'versioning', app);
	const metadata = await buildVersion(app);
	mkdirSync(output, { recursive: true });
	writeFileSync(join(output, 'version.json'), JSON.stringify(metadata, null, '\t') + '\n');
	if (app === 'homepage') {
		const template = readFileSync('apps/homepage/src/index.html', 'utf8');
		writeFileSync(join(output, 'index.html'), template.replace('__HOMEPAGE_VERSION__', metadata.version));
	}
	if (app === 'starmap') {
		writeFileSync(join(output, 'tauri.conf.json'), JSON.stringify({ version: metadata.version.split('-')[0] }) + '\n');
	}
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	void buildMetadata();
}
