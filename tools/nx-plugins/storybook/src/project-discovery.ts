/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { existsSync, globSync } from 'node:fs';
import { relative, resolve } from 'node:path';

import type { ProjectConfiguration, ProjectGraph } from '@nx/devkit';

import { STORYBOOK_PROJECT_NAME, STORYBOOK_STORY_PATTERNS, type StorybookProject } from './models.ts';

/**
 * Determines whether an Nx project contains Storybook stories.
 *
 * @param workspaceRoot Absolute workspace root.
 * @param project Nx project configuration.
 * @param projects Workspace projects, including nested project roots.
 * @returns Whether the project contains stories.
 */
export function hasStories(workspaceRoot: string, project: ProjectConfiguration, projects: ProjectConfiguration[] = []): boolean {
	const projectRoot = resolve(workspaceRoot, project.root);

	if (!existsSync(projectRoot)) {
		return false;
	}

	const nested = projects
		.map(({ root }) => relative(projectRoot, resolve(workspaceRoot, root)).replaceAll('\\', '/'))
		.filter((path) => path && path !== '..' && !path.startsWith('../'))
		.map((path) => path + '/**');

	return (
		globSync([...STORYBOOK_STORY_PATTERNS], {
			cwd: projectRoot,
			exclude: [
				...nested,
				'**/node_modules/**',
				'**/dist/**',
				'**/storybook-static/**',
				'**/.angular/**',
				'**/.nx/**',
				'**/coverage/**'
			]
		}).length > 0
	);
}

/**
 * Discovers Nx applications and libraries containing Storybook stories.
 *
 * @param workspaceRoot Absolute workspace root.
 * @param projects Nx project configurations.
 * @returns Projects containing Storybook stories.
 */
export function discoverStorybookProjects(workspaceRoot: string, projects: Record<string, ProjectConfiguration>): StorybookProject[] {
	return Object.entries(projects)
		.filter(
			([name, project]) =>
				name !== STORYBOOK_PROJECT_NAME && (project.projectType === 'application' || project.projectType === 'library')
		)
		.filter(([, project]) => hasStories(workspaceRoot, project, Object.values(projects)))
		.map(([name, configuration]) => ({
			name,
			configuration
		}))
		.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Collects projects and their transitive workspace dependencies.
 *
 * @param graph Nx project graph.
 * @param projectNames Initial project names.
 * @returns All reachable workspace projects.
 */
export function collectProjectDependencies(graph: ProjectGraph, projectNames: readonly string[]): StorybookProject[] {
	const visited = new Set<string>();
	const projects: StorybookProject[] = [];

	const visit = (name: string): void => {
		if (visited.has(name)) {
			return;
		}

		visited.add(name);

		const node = graph.nodes[name];

		if (!node) {
			return;
		}

		projects.push({
			name,
			configuration: node.data
		});

		for (const dependency of graph.dependencies[name] ?? []) {
			visit(dependency.target);
		}
	};

	for (const name of projectNames) {
		visit(name);
	}

	return projects.sort((a, b) => a.name.localeCompare(b.name));
}
