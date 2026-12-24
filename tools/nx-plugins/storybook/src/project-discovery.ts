/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { existsSync, globSync } from 'node:fs';
import { relative, resolve } from 'node:path';

import type { AssetProject } from '@application-platform/assets-nx-plugin';
import type { ProjectConfiguration } from '@nx/devkit';

import { STORYBOOK_PROJECT_NAME, STORYBOOK_STORY_PATTERNS } from './models.ts';
import { ProductFiles } from './product-files.ts';

/**
 * Discovers Nx workspace projects containing Storybook stories.
 */
export class StorybookProjectDiscovery {
	/**
	 * Discovers Nx applications and libraries containing Storybook stories.
	 *
	 * @param workspaceRoot Absolute workspace root.
	 * @param projects Nx project configurations.
	 * @returns Projects containing Storybook stories.
	 */
	public static discover(workspaceRoot: string, projects: Record<string, ProjectConfiguration>): AssetProject[] {
		const configurations = Object.values(projects);

		return Object.entries(projects)
			.filter(
				([name, project]) =>
					name !== STORYBOOK_PROJECT_NAME && (project.projectType === 'application' || project.projectType === 'library')
			)
			.filter(([, project]) => this.hasStories(workspaceRoot, project, configurations))
			.map(([name, configuration]) => ({
				name,
				configuration
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
	}

	/**
	 * Determines whether an Nx project contains Storybook stories.
	 *
	 * @param workspaceRoot Absolute workspace root.
	 * @param project Nx project configuration.
	 * @param projects Workspace projects, including nested project roots.
	 * @returns Whether the project contains stories.
	 */
	public static hasStories(
		workspaceRoot: string,
		project: ProjectConfiguration,
		projects: readonly ProjectConfiguration[] = [project]
	): boolean {
		return this.patterns(workspaceRoot, project, projects, true).length > 0;
	}

	/** Preserve recursive globs unless they would include published MDX. */
	public static patterns(
		workspaceRoot: string,
		project: ProjectConfiguration,
		projects: readonly ProjectConfiguration[],
		skipNested = false
	): string[] {
		const projectRoot = resolve(workspaceRoot, project.root);

		if (!existsSync(projectRoot)) {
			return [];
		}

		const nested = projects
			.map(({ root }) => relative(projectRoot, resolve(workspaceRoot, root)).replaceAll('\\', '/'))
			.filter((path) => path && path !== '..' && !path.startsWith('../'))
			.map((path) => path + '/**');

		const matches = globSync([...STORYBOOK_STORY_PATTERNS], {
			cwd: projectRoot,
			exclude: [
				...(skipNested ? nested : []),
				'**/node_modules/**',
				'**/dist/**',
				'**/storybook-static/**',
				'**/.angular/**',
				'**/.nx/**',
				'**/coverage/**'
			]
		}).map((path) => path.replaceAll('\\', '/'));
		const assets = projects.flatMap((configuration) => ProductFiles.assets(configuration));
		const docs = matches.filter((path) => path.endsWith('.mdx'));
		const stories = docs.filter((path) => !ProductFiles.isPublishedMdx(project.root + '/' + path, assets));
		const [tsPattern, mdxPattern] = STORYBOOK_STORY_PATTERNS;
		const typescript = matches.length > docs.length;
		if (!typescript && !stories.length) return [];
		return [tsPattern, ...(stories.length === docs.length ? [mdxPattern] : stories.sort((a, b) => a.localeCompare(b)))];
	}
}
