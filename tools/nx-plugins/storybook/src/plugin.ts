/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type CreateDependencies, DependencyType, type RawProjectGraphDependency, validateDependency } from '@nx/devkit';

import { STORYBOOK_PROJECT_NAME } from './models.ts';
import { discoverStorybookProjects } from './project-discovery.ts';

export const name = 'application-platform-storybook';

/**
 * Creates dependencies between Storybook and projects containing stories.
 */
export const createDependencies: CreateDependencies = (_options, context): RawProjectGraphDependency[] => {
	if (!context.projects[STORYBOOK_PROJECT_NAME]) {
		return [];
	}

	return discoverStorybookProjects(context.workspaceRoot, context.projects).map(({ name }): RawProjectGraphDependency => {
		const dependency: RawProjectGraphDependency = {
			source: STORYBOOK_PROJECT_NAME,
			target: name,
			type: DependencyType.implicit
		};

		validateDependency(dependency, context);

		return dependency;
	});
};
