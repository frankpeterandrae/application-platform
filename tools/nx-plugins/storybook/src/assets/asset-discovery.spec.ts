/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { StorybookAsset, StorybookProject } from '../models.ts';
import { discoverStorybookAssets, readProjectAssets, resolveProjectAssets } from './asset-discovery.ts';

describe('Asset Discovery', () => {
	let workspaceRoot: string;

	const defaultAsset: StorybookAsset = {
		glob: '**/*',
		input: '{projectRoot}/src/assets',
		output: 'assets/theme'
	};

	function createProject(name = 'theme', assets: StorybookAsset[] = [defaultAsset]): StorybookProject {
		return {
			name,
			configuration: {
				root: `libs/${name}`,
				projectType: 'library',
				metadata: { assets }
			}
		};
	}

	function createFile(path: string, content = ''): void {
		const file = join(workspaceRoot, path);

		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, content);
	}

	beforeEach(() => {
		workspaceRoot = mkdtempSync(join(tmpdir(), 'storybook-asset-test-'));
	});

	afterEach(() => {
		rmSync(workspaceRoot, {
			recursive: true,
			force: true
		});
	});

	describe('readProjectAssets', () => {
		it('reads assets from library metadata', () => {
			expect(readProjectAssets(createProject())).toEqual([defaultAsset]);
		});

		it('returns no assets when none are declared', () => {
			expect(
				readProjectAssets({
					name: 'empty',
					configuration: {
						root: 'libs/empty',
						projectType: 'library'
					}
				})
			).toEqual([]);
		});

		it('reads application build assets', () => {
			const project: StorybookProject = {
				name: 'example',
				configuration: {
					root: 'apps/example',
					projectType: 'application',
					targets: {
						build: {
							options: {
								assets: [
									{
										glob: '**/*',
										input: 'apps/example/public'
									}
								]
							}
						}
					}
				}
			};

			expect(readProjectAssets(project)).toEqual([
				{
					glob: '**/*',
					input: 'apps/example/public',
					output: ''
				}
			]);
		});

		it('rejects invalid declarations', () => {
			expect(() =>
				readProjectAssets({
					name: 'invalid',
					configuration: {
						root: 'libs/invalid',
						metadata: {
							assets: [{ input: 123 }]
						}
					}
				})
			).toThrow('Invalid asset declaration');
		});
	});

	describe('resolveProjectAssets', () => {
		it('resolves the project root placeholder', () => {
			expect(resolveProjectAssets(workspaceRoot, createProject())).toEqual([
				{
					...defaultAsset,
					projectName: 'theme',
					input: join(workspaceRoot, 'libs/theme/src/assets')
				}
			]);
		});

		it('normalizes output paths', () => {
			const project = createProject('theme', [
				{
					...defaultAsset,
					output: '/assets\\theme'
				}
			]);

			expect(resolveProjectAssets(workspaceRoot, project)[0].output).toBe('assets/theme');
		});

		it('rejects sources outside the workspace', () => {
			const project = createProject('theme', [
				{
					...defaultAsset,
					input: '../outside'
				}
			]);

			expect(() => resolveProjectAssets(workspaceRoot, project)).toThrow('Asset input outside workspace');
		});

		it('rejects output path traversal', () => {
			const project = createProject('theme', [
				{
					...defaultAsset,
					output: '../outside'
				}
			]);

			expect(() => resolveProjectAssets(workspaceRoot, project)).toThrow('Invalid asset output');
		});
	});

	describe('discoverStorybookAssets', () => {
		it('discovers files recursively', () => {
			createFile('libs/theme/src/assets/svg/check.svg');
			createFile('libs/theme/src/assets/i18n/de.json');

			const assets = discoverStorybookAssets(workspaceRoot, [createProject()]);

			expect(assets.map(({ destination }) => destination)).toEqual(['assets/theme/i18n/de.json', 'assets/theme/svg/check.svg']);
		});

		it('applies glob and ignore patterns', () => {
			createFile('libs/theme/src/assets/de.json');
			createFile('libs/theme/src/assets/test.json');
			createFile('libs/theme/src/assets/check.svg');

			const project = createProject('theme', [
				{
					...defaultAsset,
					glob: '*.json',
					ignore: ['test.json']
				}
			]);

			const assets = discoverStorybookAssets(workspaceRoot, [project]);

			expect(assets.map(({ destination }) => destination)).toEqual(['assets/theme/de.json']);
		});

		it('deduplicates identical asset mappings', () => {
			createFile('libs/theme/src/assets/check.svg');

			const project = createProject('theme', [defaultAsset, defaultAsset]);

			expect(discoverStorybookAssets(workspaceRoot, [project])).toHaveLength(1);
		});

		it('rejects conflicting destination paths', () => {
			createFile('libs/theme/src/assets/check.svg');
			createFile('libs/other/src/assets/check.svg');

			expect(() => discoverStorybookAssets(workspaceRoot, [createProject('theme'), createProject('other')])).toThrow(
				'Storybook asset collision'
			);
		});

		it('rejects missing asset directories', () => {
			expect(() => discoverStorybookAssets(workspaceRoot, [createProject()])).toThrow('Asset directory not found');
		});
	});
});
