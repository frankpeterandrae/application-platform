/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type CreateDependencies, DependencyType, type RawProjectGraphDependency, validateDependency } from '@nx/devkit';

import { STORYBOOK_PROJECT_NAME } from './models.ts';
import { StorybookProjectDiscovery } from './project-discovery.ts';

export const name = 'application-platform-storybook';

/**
 * Provides Storybook integration for the Nx project graph.
 */
class StorybookNxPlugin {
	/**
	 * Creates implicit dependencies between Storybook and projects containing stories.
	 *
	 * @param _options Nx plugin options.
	 * @param context Nx dependency creation context.
	 * @returns Implicit Storybook project dependencies.
	 */
	public static createDependencies(
		_options: Parameters<CreateDependencies>[0],
		context: Parameters<CreateDependencies>[1]
	): RawProjectGraphDependency[] {
		if (!context.projects[STORYBOOK_PROJECT_NAME]) {
			return [];
		}

		return StorybookProjectDiscovery.discover(context.workspaceRoot, context.projects).map(({ name }): RawProjectGraphDependency => {
			const dependency: RawProjectGraphDependency = {
				source: STORYBOOK_PROJECT_NAME,
				target: name,
				type: DependencyType.implicit
			};

			validateDependency(dependency, context);

			return dependency;
		});
	}
}

export const createDependencies: CreateDependencies = StorybookNxPlugin.createDependencies;
