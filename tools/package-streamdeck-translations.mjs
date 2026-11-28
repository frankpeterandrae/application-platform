import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [configPath, pluginDirectory] = process.argv.slice(2);
const { outputPath, projectName } = JSON.parse(readFileSync(configPath, 'utf8'));

for (const language of ['de', 'en']) {
	const filename = `${language}.json`;
	const catalogs = JSON.parse(readFileSync(join(outputPath, filename), 'utf8'));
	const catalog = catalogs[projectName];

	if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) {
		throw new Error(`Missing ${projectName} catalog in ${join(outputPath, filename)}`);
	}

	writeFileSync(join(pluginDirectory, filename), `${JSON.stringify(catalog, null, '\t')}\n`);
}
