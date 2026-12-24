import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function updateStreamdeckManifest(plugin: string, build: string): void {
	const metadataPath = join(build, 'version.json');
	const { version } = JSON.parse(readFileSync(metadataPath, 'utf8'));
	const manifest = join(plugin, 'manifest.json');
	const config = JSON.parse(readFileSync(manifest, 'utf8'));
	config.Version = version.split('-')[0] + '.0';
	writeFileSync(manifest, JSON.stringify(config, null, '\t') + '\n');
	copyFileSync(metadataPath, join(plugin, 'version.json'));
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	const [plugin, build] = process.argv.slice(2);
	if (!plugin || !build) throw new Error('Expected plugin and build directories');
	updateStreamdeckManifest(plugin, build);
}
