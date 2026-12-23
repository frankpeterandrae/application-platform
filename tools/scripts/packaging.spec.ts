import { expect, it } from 'vitest';

import { workspace } from './test-setup';

it('packages separate Z21 checkouts without building or publishing', async () => {
	const { put, run, read } = workspace();
	put('ui/dist/apps/z21-ui/browser/version.json', '"ui"');
	put('server/apps/z21-server/config.json', '{}');
	put('server/dist/apps/z21-server/version.json', '"server"');
	await run(() => import('./packaging/package-z21'), 'ui', 'server');
	expect(read('release/config.json')).toBe('{}');
	expect(read('release/public/version.json')).toBe('"ui"');
	expect(read('release/server/version.json')).toBe('"server"');
});

it('extracts just the selected Stream Deck catalogs', async () => {
	const { put, run, read } = workspace();
	put('plugin/i18n.configuration', JSON.stringify({ outputPath: 'catalogs', projectName: 'sample' }));
	for (const language of ['de', 'en']) put('catalogs/' + language + '.json', JSON.stringify({ sample: { language }, other: {} }));
	await run(() => import('./packaging/package-streamdeck-translations'), 'plugin/i18n.configuration', 'plugin');
	for (const language of ['de', 'en']) expect(JSON.parse(read('plugin/' + language + '.json'))).toEqual({ language });
});

it('generates deployment files in the production directory', async () => {
	const { put, run, read } = workspace();
	put('apps/homepage/src/app/app.routes.ts', "export const routes = [{path:'sample'},{path:'dev-only'},{path:'**'}];");
	await run(() => import('./homepage/generate-htaccess'));
	await run(() => import('./homepage/generate-sitemap'));
	expect(read('dist/production/.htaccess')).toContain('RewriteRule ^sample$');
	expect(read('dist/production/.htaccess')).not.toContain('dev-only');
	expect(read('dist/production/sitemap.xml')).not.toContain('dev-only');
	expect(read('dist/production/sitemap.xml')).toContain('sample');
});

it('combines production and font licenses', async () => {
	const { put, run, read } = workspace();
	put('tmp/foss-licenses.json', JSON.stringify({ library: { licenses: 'MIT' } }));
	put('licenses/font-licenses.json', JSON.stringify({ fonts: ['OFL'] }));
	await run(() => import('./quality/combine-licenses'));
	expect(JSON.parse(read('dist/production/assets/licenses/foss-licenses.json'))).toEqual({
		library: { licenses: 'MIT' },
		fonts: ['OFL']
	});
});

it('only sorts exports in staged index files', async () => {
	const { put, run, read } = workspace();
	const input = 'export {z};\nexport {a};';
	put('index.ts', input);
	put('other.ts', input);
	await run(() => import('./quality/sort-exports'), 'index.ts', 'other.ts');
	expect(read('index.ts')).toBe('export {a};\nexport {z};');
	expect(read('other.ts')).toBe(input);
});
it('preserves a previous release when Z21 inputs are incomplete', async () => {
	const { put, read, run } = workspace();
	put('release/version.json', 'previous');
	await expect(run(() => import('./packaging/package-z21'), 'ui')).rejects.toThrow('Usage:');
	await expect(run(() => import('./packaging/package-z21'), 'ui', 'server')).rejects.toThrow('Build metadata is missing');
	expect(read('release/version.json')).toBe('previous');
});

it('validates both Stream Deck languages before replacing either catalog', async () => {
	const { put, read, run } = workspace();
	put('plugin/i18n.configuration', JSON.stringify({ outputPath: 'catalogs', projectName: 'sample' }));
	put('plugin/de.json', 'previous');
	put('catalogs/de.json', '{"sample":{"title":"Neu"}}');
	put('catalogs/en.json', '{"sample":[]}');
	await expect(run(() => import('./packaging/package-streamdeck-translations'), 'plugin/i18n.configuration', 'plugin')).rejects.toThrow(
		'Missing sample catalog'
	);
	expect(read('plugin/de.json')).toBe('previous');
});
