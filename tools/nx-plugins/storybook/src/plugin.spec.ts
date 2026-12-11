/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { CreateDependencies } from '@nx/devkit';
import { DependencyType, validateDependency } from '@nx/devkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createDependencies } from './plugin.ts';
import { discoverStorybookProjects } from './project-discovery.ts';

vi.mock('@nx/devkit', async (importOriginal) => ({
	...(await importOriginal<typeof import('@nx/devkit')>()),
	validateDependency: vi.fn()
}));

vi.mock('./project-discovery.ts', () => ({
	discoverStorybookProjects: vi.fn()
}));

describe('Storybook Nx Plugin', () => {
	type Context = Parameters<CreateDependencies>[1];

	const context: Context = {
		workspaceRoot: '/workspace',
		nxJsonConfiguration: {},
		projects: {
			'ui-storybook': {
				root: 'apps/ui-storybook',
				projectType: 'application'
			},
			theme: {
				root: 'libs/theme',
				projectType: 'library'
			}
		},
		externalNodes: {},
		fileMap: {
			projectFileMap: {},
			nonProjectFiles: []
		},
		filesToProcess: {
			projectFileMap: {},
			nonProjectFiles: []
		}
	};

	beforeEach(() => {
		vi.resetAllMocks();
	});

	it('creates implicit dependencies for discovered projects', async () => {
		vi.mocked(discoverStorybookProjects).mockReturnValue([
			{
				name: 'theme',
				configuration: context.projects['theme']
			}
		]);

		const result = await createDependencies({}, context);

		expect(result).toEqual([
			{
				source: 'ui-storybook',
				target: 'theme',
				type: DependencyType.implicit
			}
		]);

		expect(validateDependency).toHaveBeenCalledOnce();
	});

	it('returns no dependencies without Storybook', async () => {
		const result = await createDependencies(
			{},
			{
				...context,
				projects: {}
			}
		);

		expect(result).toEqual([]);
		expect(discoverStorybookProjects).not.toHaveBeenCalled();
	});

	it('returns no dependencies without discovered stories', async () => {
		vi.mocked(discoverStorybookProjects).mockReturnValue([]);

		expect(await createDependencies({}, context)).toEqual([]);
	});
});
