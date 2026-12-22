/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { relative, resolve } from 'node:path';

import { createProjectGraphAsync, workspaceRoot } from '@nx/devkit';
import { tsImport } from 'tsx/esm/api';

import { StorybookAssetMaterializer } from './assets/asset-materializer.ts';
import { STORYBOOK_PROJECT_NAME, type StorybookStaticDirectory } from './models.ts';
import { StorybookProjectDiscovery } from './project-discovery.ts';

type AssetsPlugin = typeof import('@application-platform/assets-nx-plugin');

export interface DynamicStorybookConfig {
	stories: string[];
	staticDirs: StorybookStaticDirectory[];
}

/**
 * Creates the dynamic Storybook configuration from the Nx project graph.
 */
export class StorybookConfigFactory {
	/**
	 * Resolves stories and static asset directories.
	 *
	 * @param configDirectory Storybook configuration directory.
	 * @returns Dynamic Storybook configuration.
	 */
	public static async create(configDirectory: string): Promise<DynamicStorybookConfig> {
		const { AssetConsumer, AssetDiscovery, ProjectDependencies } = await this.loadAssetsPlugin();

		const graph = await createProjectGraphAsync();

		const projects = Object.fromEntries(Object.entries(graph.nodes).map(([name, node]) => [name, node.data]));

		const storyProjects = StorybookProjectDiscovery.discover(workspaceRoot, projects);

		const relevantProjects = ProjectDependencies.collect(graph, [STORYBOOK_PROJECT_NAME, ...storyProjects.map(({ name }) => name)]);

		const stories = storyProjects.flatMap(({ configuration }) => {
			// A parent's recursive patterns already cover its nested story projects.
			if (storyProjects.some(({ configuration: parent }) => configuration.root.startsWith(parent.root + '/'))) {
				return [];
			}

			const projectRoot = resolve(workspaceRoot, configuration.root);
			const relativeRoot = relative(configDirectory, projectRoot).replaceAll('\\', '/');

			return StorybookProjectDiscovery.patterns(workspaceRoot, configuration, Object.values(projects)).map(
				(pattern) => `${relativeRoot}/${pattern}`
			);
		});

		const assets = AssetDiscovery.discoverAssets(workspaceRoot, relevantProjects, AssetConsumer.STORYBOOK);

		const outputRoot = this.createTemporaryDirectory();

		StorybookAssetMaterializer.materialize(outputRoot, assets);

		return {
			stories: ['../src/**/*.stories.ts', '../docs/**/*.mdx', ...stories],
			staticDirs: [
				{
					from: relative(configDirectory, outputRoot).replaceAll('\\', '/'),
					to: '/'
				}
			]
		};
	}

	private static async loadAssetsPlugin(): Promise<AssetsPlugin> {
		const assetsModule: AssetsPlugin | { default: AssetsPlugin } = await tsImport('@application-platform/assets-nx-plugin', {
			parentURL: import.meta.url,
			tsconfig: resolve(workspaceRoot, 'tsconfig.base.json')
		});

		return 'default' in assetsModule ? assetsModule.default : assetsModule;
	}

	private static createTemporaryDirectory(): string {
		const temporaryRoot = resolve(workspaceRoot, 'tmp/storybook');

		mkdirSync(temporaryRoot, {
			recursive: true
		});

		const outputRoot = mkdtempSync(resolve(temporaryRoot, 'assets-'));

		// Concurrent Storybook processes own separate directories.
		process.once('exit', () => {
			rmSync(outputRoot, {
				recursive: true,
				force: true,
				maxRetries: 3
			});
		});

		return outputRoot;
	}
}
