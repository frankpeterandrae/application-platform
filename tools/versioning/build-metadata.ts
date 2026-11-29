import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildVersion, git, sourceState } from './git-version';

const [app] = process.argv.slice(2);

if (app === '--cache-key') {
	console.log(JSON.stringify([sourceState(), git('show-ref', '--tags', '--head')]));
} else {
	if (!app || !/^[a-z0-9][a-z0-9-]*$/.test(app)) throw new Error('Expected an Nx application name');
	const output = join('tmp', 'versioning', app);
	const metadata = buildVersion(app);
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
