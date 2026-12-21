/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { AssetDiscovery } from './asset-discovery.ts';
import { AssetConsumer, type AssetProject, type ProjectAsset, type ResolvedProjectAsset } from './models.ts';

describe('AssetDiscovery', () => {
	const defaultAsset: ProjectAsset = {
		glob: '**/*',
		input: '{projectRoot}/src/assets',
		output: 'assets/theme'
	};

	function createProject(name = 'theme', assets: unknown = [defaultAsset]): AssetProject {
		return {
			name,
			configuration: {
				root: `libs/${name}`,
				projectType: 'library',
				metadata: { assets }
			}
		};
	}

	describe('readProjectAssets', () => {
		it('reads assets from library metadata', () => {
			expect(AssetDiscovery.readProjectAssets(createProject(), AssetConsumer.APPLICATION)).toEqual([defaultAsset]);
		});

		it('returns no assets when none are declared', () => {
			const project: AssetProject = {
				name: 'empty',
				configuration: {
					root: 'libs/empty',
					projectType: 'library'
				}
			};

			expect(AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toEqual([]);
		});

		it('reads assets from application metadata', () => {
			const project: AssetProject = {
				name: 'example',
				configuration: {
					root: 'apps/example',
					projectType: 'application',
					metadata: {
						assets: [
							{
								glob: '**/*',
								input: '{projectRoot}/public',
								output: '/'
							}
						]
					}
				}
			};

			expect(AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toEqual([
				{
					glob: '**/*',
					input: '{projectRoot}/public',
					output: '/'
				}
			]);
		});

		it('preserves ignore patterns', () => {
			const asset: ProjectAsset = {
				...defaultAsset,
				ignore: ['**/impressum.json']
			};

			const project = createProject('homepage', [asset]);

			expect(AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toEqual([asset]);
		});

		describe('consumer filtering', () => {
			const applicationAsset: ProjectAsset = {
				...defaultAsset,
				output: 'assets/application',
				consumers: [AssetConsumer.APPLICATION]
			};

			const storybookAsset: ProjectAsset = {
				...defaultAsset,
				output: 'assets/storybook',
				consumers: [AssetConsumer.STORYBOOK]
			};

			const sharedAsset: ProjectAsset = {
				...defaultAsset,
				output: 'assets/shared',
				consumers: [AssetConsumer.APPLICATION, AssetConsumer.STORYBOOK]
			};

			const project = createProject('theme', [defaultAsset, applicationAsset, storybookAsset, sharedAsset]);

			it('returns only assets available to applications', () => {
				expect(AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toEqual([
					defaultAsset,
					applicationAsset,
					sharedAsset
				]);
			});

			it('returns only assets available to Storybook', () => {
				expect(AssetDiscovery.readProjectAssets(project, AssetConsumer.STORYBOOK)).toEqual([
					defaultAsset,
					storybookAsset,
					sharedAsset
				]);
			});

			it('returns an empty array when no assets match the consumer', () => {
				const storybookProject = createProject('storybook', [storybookAsset]);

				expect(AssetDiscovery.readProjectAssets(storybookProject, AssetConsumer.APPLICATION)).toEqual([]);
			});
		});

		describe('validation', () => {
			it.each(['invalid', 42, true, {}])('rejects invalid asset configuration %p', (assets) => {
				const project = createProject('invalid', assets);

				expect(() => AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toThrow(
					'Invalid asset configuration in project "invalid".'
				);
			});

			it.each([
				null,
				42,
				'assets',
				{},
				{ ...defaultAsset, glob: 42 },
				{ ...defaultAsset, input: false },
				{ ...defaultAsset, output: null },
				{ ...defaultAsset, ignore: 'invalid' },
				{ ...defaultAsset, ignore: [42] }
			])('rejects invalid asset declaration %p', (asset) => {
				const project = createProject('invalid', [asset]);

				expect(() => AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toThrow(
					'Invalid asset declaration in project "invalid"'
				);
			});

			it.each([
				{ consumers: [] },
				{ consumers: null },
				{ consumers: 'application' },
				{ consumers: ['unknown'] },
				{ consumers: [42] },
				{ consumers: [AssetConsumer.APPLICATION, 'unknown'] }
			])('rejects invalid consumer configuration %p', ({ consumers }) => {
				const project = createProject('invalid', [{ ...defaultAsset, consumers }]);

				expect(() => AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toThrow(
					'Invalid asset declaration in project "invalid"'
				);
			});
		});

		it('returns no assets for empty metadata assets', () => {
			const project = createProject('empty', []);

			expect(AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toEqual([]);
		});

		it('defaults the output to an empty string when omitted', () => {
			const project = createProject('example', [
				{
					glob: '**/*',
					input: '{projectRoot}/public'
				}
			]);

			expect(AssetDiscovery.readProjectAssets(project, AssetConsumer.APPLICATION)).toEqual([
				{
					glob: '**/*',
					input: '{projectRoot}/public',
					output: ''
				}
			]);
		});
	});

	describe('resolveProjectAssets', () => {
		const workspaceRoot = resolve('workspace');

		it('resolves the project root placeholder', () => {
			const project = createProject();

			expect(AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION)).toEqual([
				{
					...defaultAsset,
					projectName: 'theme',
					input: join(workspaceRoot, 'libs/theme/src/assets')
				}
			]);
		});

		it('resolves workspace-relative input paths', () => {
			const project = createProject('homepage', [
				{
					...defaultAsset,
					input: 'apps/homepage/public'
				}
			]);

			const assets = AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION);

			expect(assets[0].input).toBe(join(workspaceRoot, 'apps/homepage/public'));
		});

		it('resolves generated assets without requiring the directory to exist', () => {
			const project = createProject('homepage', [
				{
					glob: 'version.json',
					input: 'tmp/versioning/homepage',
					output: '/'
				}
			]);

			expect(AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION)).toEqual([
				{
					projectName: 'homepage',
					glob: 'version.json',
					input: join(workspaceRoot, 'tmp/versioning/homepage'),
					output: '.'
				}
			]);
		});

		it.each([
			['assets/theme', 'assets/theme'],
			['/assets/theme', 'assets/theme'],
			['/assets\\theme', 'assets/theme'],
			['assets//theme', 'assets/theme'],
			['/', '.'],
			['', '.']
		])('normalizes output path %s to %s', (output, expected) => {
			const project = createProject('theme', [{ ...defaultAsset, output }]);

			const assets = AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION);

			expect(assets[0].output).toBe(expected);
		});

		it.each(['..', '../outside', '..\\outside', 'libs/../../outside'])('rejects input outside the workspace: %s', (input) => {
			const project = createProject('theme', [{ ...defaultAsset, input }]);

			expect(() => AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION)).toThrow(
				'Asset input outside workspace'
			);
		});

		it.each(['../outside', '..\\outside', 'assets/../outside', 'C:\\outside', 'D:/outside'])(
			'rejects invalid output path: %s',
			(output) => {
				const project = createProject('theme', [{ ...defaultAsset, output }]);

				expect(() => AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION)).toThrow(
					'Invalid asset output'
				);
			}
		);

		it('resolves only assets matching the requested consumer', () => {
			const project = createProject('theme', [
				defaultAsset,
				{
					...defaultAsset,
					input: '{projectRoot}/src/storybook/assets',
					output: 'assets/storybook',
					consumers: [AssetConsumer.STORYBOOK]
				}
			]);

			const assets = AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION);

			expect(assets).toHaveLength(1);
			expect(assets[0].output).toBe('assets/theme');
		});
	});

	describe('discoverAssetFiles', () => {
		let workspaceRoot: string;
		let asset: ResolvedProjectAsset;

		function createFile(path: string, content = ''): void {
			const file = join(asset.input, path);

			mkdirSync(dirname(file), { recursive: true });
			writeFileSync(file, content);
		}

		beforeEach(() => {
			workspaceRoot = mkdtempSync(join(tmpdir(), 'asset-discovery-test-'));

			asset = {
				...defaultAsset,
				projectName: 'theme',
				input: join(workspaceRoot, 'assets')
			};

			mkdirSync(asset.input, { recursive: true });
		});

		afterEach(() => {
			rmSync(workspaceRoot, {
				recursive: true,
				force: true
			});
		});

		it('discovers files recursively', () => {
			createFile('svg/check.svg');
			createFile('i18n/de.json');

			const files = AssetDiscovery.discoverAssetFiles(asset);

			expect(files).toHaveLength(2);
			expect(files).toEqual(
				expect.arrayContaining([
					{
						projectName: 'theme',
						source: join(asset.input, 'svg/check.svg'),
						destination: 'assets/theme/svg/check.svg'
					},
					{
						projectName: 'theme',
						source: join(asset.input, 'i18n/de.json'),
						destination: 'assets/theme/i18n/de.json'
					}
				])
			);
		});

		it('applies glob patterns', () => {
			createFile('de.json');
			createFile('en.json');
			createFile('check.svg');
			createFile('nested/fr.json');

			const files = AssetDiscovery.discoverAssetFiles({
				...asset,
				glob: '*.json'
			});

			expect(files.map(({ destination }) => destination).sort()).toEqual(['assets/theme/de.json', 'assets/theme/en.json']);
		});

		it('applies ignore patterns recursively', () => {
			createFile('i18n/de.json');
			createFile('i18n/impressum.json');
			createFile('impressum.json');

			const files = AssetDiscovery.discoverAssetFiles({
				...asset,
				ignore: ['**/impressum.json']
			});

			expect(files.map(({ destination }) => destination)).toEqual(['assets/theme/i18n/de.json']);
		});

		it('combines glob and ignore patterns', () => {
			createFile('de.json');
			createFile('test.json');
			createFile('check.svg');

			const files = AssetDiscovery.discoverAssetFiles({
				...asset,
				glob: '*.json',
				ignore: ['test.json']
			});

			expect(files.map(({ destination }) => destination)).toEqual(['assets/theme/de.json']);
		});

		it('excludes directories from the result', () => {
			mkdirSync(join(asset.input, 'empty'), { recursive: true });

			expect(AssetDiscovery.discoverAssetFiles(asset)).toEqual([]);
		});

		it('returns an empty array when no files match', () => {
			createFile('check.svg');

			expect(
				AssetDiscovery.discoverAssetFiles({
					...asset,
					glob: '*.json'
				})
			).toEqual([]);
		});

		it('places generated version files in the output root', () => {
			createFile('version.json');
			createFile('other.json');

			const files = AssetDiscovery.discoverAssetFiles({
				...asset,
				glob: 'version.json',
				output: '.'
			});

			expect(files).toEqual([
				{
					projectName: 'theme',
					source: join(asset.input, 'version.json'),
					destination: 'version.json'
				}
			]);
		});

		it('rejects missing asset directories', () => {
			expect(() =>
				AssetDiscovery.discoverAssetFiles({
					...asset,
					input: join(workspaceRoot, 'missing')
				})
			).toThrow('Asset directory not found in project "theme"');
		});

		it('rejects files as input directories', () => {
			createFile('file.json');

			expect(() =>
				AssetDiscovery.discoverAssetFiles({
					...asset,
					input: join(asset.input, 'file.json')
				})
			).toThrow('Asset directory not found in project "theme"');
		});

		it('rejects files outside the input directory', () => {
			writeFileSync(join(workspaceRoot, 'outside.json'), '');

			expect(() =>
				AssetDiscovery.discoverAssetFiles({
					...asset,
					glob: '../outside.json'
				})
			).toThrow('Asset outside input directory in project "theme"');
		});
	});

	describe('discoverAssets', () => {
		let workspaceRoot: string;

		function createProjectFile(projectName: string, path: string): void {
			const file = join(workspaceRoot, 'libs', projectName, 'src/assets', path);

			mkdirSync(dirname(file), { recursive: true });
			writeFileSync(file, '');
		}

		beforeEach(() => {
			workspaceRoot = mkdtempSync(join(tmpdir(), 'asset-discovery-test-'));
		});

		afterEach(() => {
			rmSync(workspaceRoot, {
				recursive: true,
				force: true
			});
		});

		it('returns an empty array when no projects are provided', () => {
			expect(AssetDiscovery.discoverAssets(workspaceRoot, [], AssetConsumer.APPLICATION)).toEqual([]);
		});

		it('discovers assets across multiple projects', () => {
			createProjectFile('theme', 'check.svg');
			createProjectFile('editor', 'de.json');

			const projects = [createProject('theme'), createProject('editor', [{ ...defaultAsset, output: 'assets/editor' }])];

			const files = AssetDiscovery.discoverAssets(workspaceRoot, projects, AssetConsumer.APPLICATION);

			expect(files).toEqual([
				{
					projectName: 'editor',
					source: join(workspaceRoot, 'libs/editor/src/assets/de.json'),
					destination: 'assets/editor/de.json'
				},
				{
					projectName: 'theme',
					source: join(workspaceRoot, 'libs/theme/src/assets/check.svg'),
					destination: 'assets/theme/check.svg'
				}
			]);
		});

		it('deduplicates identical asset mappings', () => {
			createProjectFile('theme', 'check.svg');

			const project = createProject('theme', [defaultAsset, defaultAsset]);

			const files = AssetDiscovery.discoverAssets(workspaceRoot, [project], AssetConsumer.APPLICATION);

			expect(files).toHaveLength(1);
		});

		it('allows the same source to be mapped to different destinations', () => {
			createProjectFile('theme', 'check.svg');

			const project = createProject('theme', [defaultAsset, { ...defaultAsset, output: 'assets/icons' }]);

			const files = AssetDiscovery.discoverAssets(workspaceRoot, [project], AssetConsumer.APPLICATION);

			expect(files.map(({ destination }) => destination)).toEqual(['assets/icons/check.svg', 'assets/theme/check.svg']);
		});

		it('rejects conflicting destination paths', () => {
			createProjectFile('theme', 'check.svg');
			createProjectFile('other', 'check.svg');

			const projects = [createProject('theme'), createProject('other')];

			expect(() => AssetDiscovery.discoverAssets(workspaceRoot, projects, AssetConsumer.APPLICATION)).toThrow(
				'Asset collision: assets/theme/check.svg'
			);
		});

		it('sorts assets independently of project order', () => {
			createProjectFile('theme', 'z.svg');
			createProjectFile('other', 'a.svg');

			const theme = createProject('theme');
			const other = createProject('other');

			const first = AssetDiscovery.discoverAssets(workspaceRoot, [theme, other], AssetConsumer.APPLICATION);

			const second = AssetDiscovery.discoverAssets(workspaceRoot, [other, theme], AssetConsumer.APPLICATION);

			expect(first).toEqual(second);
			expect(first.map(({ destination }) => destination)).toEqual(['assets/theme/a.svg', 'assets/theme/z.svg']);
		});

		it('skips asset directories belonging to other consumers', () => {
			createProjectFile('theme', 'check.svg');

			const projects = [
				createProject('theme'),
				createProject('storybook', [
					{
						...defaultAsset,
						consumers: [AssetConsumer.STORYBOOK]
					}
				])
			];

			const files = AssetDiscovery.discoverAssets(workspaceRoot, projects, AssetConsumer.APPLICATION);

			expect(files).toHaveLength(1);
			expect(files[0].destination).toBe('assets/theme/check.svg');
		});

		it('rejects missing asset directories', () => {
			expect(() => AssetDiscovery.discoverAssets(workspaceRoot, [createProject()], AssetConsumer.APPLICATION)).toThrow(
				'Asset directory not found'
			);
		});
	});
});
