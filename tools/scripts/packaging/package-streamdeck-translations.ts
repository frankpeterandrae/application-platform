import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [configPath, pluginDirectory] = process.argv.slice(2);
const { outputPath, projectName }: { outputPath: string; projectName: string } = JSON.parse(readFileSync(configPath, 'utf8'));

const translations = ['de', 'en'].map((language) => {
	const filename = `${language}.json`;
	const catalogs: Record<string, unknown> = JSON.parse(readFileSync(join(outputPath, filename), 'utf8'));
	const catalog = catalogs[projectName];

	if (!catalog || typeof catalog !== 'object' || Array.isArray(catalog)) {
		throw new Error(`Missing ${projectName} catalog in ${join(outputPath, filename)}`);
	}

	return { filename, catalog };
});

for (const { filename, catalog } of translations) {
	writeFileSync(join(pluginDirectory, filename), `${JSON.stringify(catalog, null, '\t')}\n`);
}
