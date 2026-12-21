/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';

import type { ProjectGraph } from '@nx/devkit';
import { describe, expect, it } from 'vitest';

import { AngularAssets } from './angular-assets.ts';
import { AssetConsumer } from './models.ts';

describe('AngularAssets', () => {
	const workspaceRoot = resolve('workspace');

	const graph: ProjectGraph = {
		nodes: {
			app: {
				name: 'app',
				type: 'app',
				data: {
					root: 'apps/app',
					projectType: 'application',
					metadata: {
						assets: [
							{
								glob: '**/*',
								input: '{projectRoot}/public',
								output: '/',
								ignore: ['**/impressum.json']
							},
							{
								glob: 'version.json',
								input: 'tmp/versioning/app',
								output: '/',
								consumers: [AssetConsumer.APPLICATION]
							}
						]
					}
				}
			},
			feature: {
				name: 'feature',
				type: 'lib',
				data: {
					root: 'libs/feature',
					projectType: 'library',
					metadata: {
						assets: [
							{
								glob: '*.json',
								input: '{projectRoot}/src/assets',
								output: 'assets/feature'
							}
						]
					}
				}
			},
			theme: {
				name: 'theme',
				type: 'lib',
				data: {
					root: 'libs/shared/theme',
					projectType: 'library',
					metadata: {
						assets: [
							{
								glob: '**/*',
								input: '{projectRoot}/src/assets',
								output: 'assets/theme'
							},
							{
								glob: '*.json',
								input: '{projectRoot}/src/storybook/assets',
								output: 'assets/storybook',
								consumers: [AssetConsumer.STORYBOOK]
							}
						]
					}
				}
			}
		},
		dependencies: {
			app: [{ source: 'app', target: 'feature', type: 'dynamic' }],
			feature: [{ source: 'feature', target: 'theme', type: 'static' }],
			theme: []
		}
	};

	describe('resolve', () => {
		it('resolves application assets with workspace-relative paths', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			expect(assets).toContainEqual({
				glob: '**/*',
				input: 'apps/app/public',
				output: '/',
				ignore: ['**/impressum.json']
			});
		});

		it('includes assets of direct dependencies', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			expect(assets).toContainEqual({
				glob: '*.json',
				input: 'libs/feature/src/assets',
				output: 'assets/feature'
			});
		});

		it('includes assets of transitive dependencies', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			expect(assets).toContainEqual({
				glob: '**/*',
				input: 'libs/shared/theme/src/assets',
				output: 'assets/theme'
			});
		});

		it('excludes Storybook-specific assets', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			expect(assets.map(({ output }) => output)).not.toContain('assets/storybook');
		});

		it('includes generated assets without requiring existing files', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			expect(assets).toContainEqual({
				glob: 'version.json',
				input: 'tmp/versioning/app',
				output: '/'
			});
		});

		it('removes internal asset metadata', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			for (const asset of assets) {
				expect(asset).not.toHaveProperty('projectName');
				expect(asset).not.toHaveProperty('consumers');
			}
		});

		it('uses forward slashes for all input paths', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			for (const asset of assets) {
				expect(asset.input).not.toContain('\\');
			}
		});

		it('omits ignore when no patterns are configured', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			const theme = assets.find(({ output }) => output === 'assets/theme');

			expect(theme).toBeDefined();
			expect(theme).not.toHaveProperty('ignore');
		});

		it('returns independent ignore patterns', () => {
			const assets = AngularAssets.resolve(workspaceRoot, graph, 'app');
			const application = assets.find(({ input }) => input === 'apps/app/public');

			expect(application?.ignore).toEqual(['**/impressum.json']);

			application?.ignore?.push('**/additional.json');

			const updatedAssets = AngularAssets.resolve(workspaceRoot, graph, 'app');

			expect(updatedAssets.find(({ input }) => input === 'apps/app/public')?.ignore).toEqual(['**/impressum.json']);
		});

		it('returns an empty array for projects without assets or dependencies', () => {
			const emptyGraph: ProjectGraph = {
				nodes: {
					empty: {
						name: 'empty',
						type: 'app',
						data: {
							root: 'apps/empty',
							projectType: 'application'
						}
					}
				},
				dependencies: {
					empty: []
				}
			};

			expect(AngularAssets.resolve(workspaceRoot, emptyGraph, 'empty')).toEqual([]);
		});

		it('rejects unknown projects', () => {
			expect(() => AngularAssets.resolve(workspaceRoot, graph, 'unknown')).toThrow('Unknown Nx project "unknown".');
		});
	});
});
