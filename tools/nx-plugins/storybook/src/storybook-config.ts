/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { createProjectGraphAsync, workspaceRoot } from '@nx/devkit';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { relative, resolve } from 'node:path';

import { discoverStorybookAssets } from './assets/asset-discovery.ts';
import { materializeStorybookAssets } from './assets/asset-materializer.ts';
import { STORYBOOK_PROJECT_NAME, STORYBOOK_STORY_PATTERNS, type StorybookStaticDirectory } from './models.ts';
import { collectProjectDependencies, discoverStorybookProjects } from './project-discovery.ts';

export interface DynamicStorybookConfig {
	stories: string[];
	staticDirs: StorybookStaticDirectory[];
}

/**
 * Resolves the Storybook configuration based on the Nx project graph.
 *
 * @param configDirectory Storybook configuration directory.
 * @returns Dynamic Storybook configuration.
 */
export async function createStorybookConfig(configDirectory: string): Promise<DynamicStorybookConfig> {
	const graph = await createProjectGraphAsync();

	const projects = Object.fromEntries(Object.entries(graph.nodes).map(([name, node]) => [name, node.data]));

	const storyProjects = discoverStorybookProjects(workspaceRoot, projects);

	const relevantProjects = collectProjectDependencies(graph, [STORYBOOK_PROJECT_NAME, ...storyProjects.map(({ name }) => name)]);

	const stories = storyProjects.flatMap(({ configuration }) => {
		// A parent's recursive patterns already cover its nested story projects.
		if (storyProjects.some(({ configuration: parent }) => configuration.root.startsWith(parent.root + '/'))) {
			return [];
		}

		const projectRoot = resolve(workspaceRoot, configuration.root);

		const relativeRoot = relative(configDirectory, projectRoot).replaceAll('\\', '/');

		return STORYBOOK_STORY_PATTERNS.map((pattern) => `${relativeRoot}/${pattern}`);
	});

	const assets = discoverStorybookAssets(workspaceRoot, relevantProjects);

	const temporaryRoot = resolve(workspaceRoot, 'tmp/storybook');

	mkdirSync(temporaryRoot, {
		recursive: true
	});

	const outputRoot = mkdtempSync(resolve(temporaryRoot, 'assets-'));

	// Concurrent Storybook processes own separate directories.
	process.once('exit', () => {
		rmSync(outputRoot, { recursive: true, force: true, maxRetries: 3 });
	});

	materializeStorybookAssets(outputRoot, assets);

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
