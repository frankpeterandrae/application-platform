/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ProjectGraph } from '@nx/devkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	createProjectGraphAsync: vi.fn(),
	tsImport: vi.fn(),
	discover: vi.fn(),
	patterns: vi.fn(),
	collect: vi.fn(),
	discoverAssets: vi.fn(),
	materialize: vi.fn()
}));

vi.mock('@nx/devkit', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@nx/devkit')>();
	return { ...actual, createProjectGraphAsync: mocks.createProjectGraphAsync };
});

vi.mock('tsx/esm/api', () => ({ tsImport: mocks.tsImport }));
vi.mock('./project-discovery.ts', () => ({
	StorybookProjectDiscovery: { discover: mocks.discover, patterns: mocks.patterns }
}));
vi.mock('./assets/asset-materializer.ts', () => ({
	StorybookAssetMaterializer: { materialize: mocks.materialize }
}));

import { workspaceRoot } from '@nx/devkit';

import { StorybookConfigFactory } from './storybook-config.ts';

describe('StorybookConfigFactory', () => {
	const graph: ProjectGraph = {
		nodes: {
			'ui-storybook': { name: 'ui-storybook', type: 'app', data: { root: 'apps/ui-storybook' } },
			parent: { name: 'parent', type: 'lib', data: { root: 'libs/group' } },
			child: { name: 'child', type: 'lib', data: { root: 'libs/group/nested' } }
		},
		dependencies: {
			'ui-storybook': [],
			parent: [],
			child: []
		}
	};
	const discovered = [
		{ name: 'parent', configuration: { root: 'libs/group' } },
		{ name: 'child', configuration: { root: 'libs/group/nested' } }
	];
	const plugin = {
		AssetConsumer: { STORYBOOK: 'storybook' },
		AssetDiscovery: { discoverAssets: mocks.discoverAssets },
		ProjectDependencies: { collect: mocks.collect }
	};

	beforeEach(() => {
		vi.resetAllMocks();
		mocks.createProjectGraphAsync.mockResolvedValue(graph);
		mocks.discover.mockReturnValue(discovered);
		mocks.patterns.mockReturnValue(['src/**/*.stories.ts']);
		mocks.collect.mockReturnValue(['ui-storybook', 'parent', 'child']);
		mocks.discoverAssets.mockReturnValue([{ source: 'asset.svg' }]);
		mocks.tsImport.mockResolvedValue(plugin);
	});

	it('creates stories only for outer projects and materializes Storybook assets', async () => {
		const configDirectory = `${workspaceRoot}/apps/ui-storybook/.storybook`;

		const config = await StorybookConfigFactory.create(configDirectory);

		expect(mocks.collect).toHaveBeenCalledWith(graph, ['ui-storybook', 'parent', 'child']);
		expect(mocks.patterns).toHaveBeenCalledTimes(1);
		expect(mocks.patterns).toHaveBeenCalledWith(workspaceRoot, discovered[0].configuration, [
			...Object.values(graph.nodes).map(({ data }) => data)
		]);
		expect(mocks.discoverAssets).toHaveBeenCalledWith(workspaceRoot, ['ui-storybook', 'parent', 'child'], 'storybook');
		expect(mocks.materialize).toHaveBeenCalledWith(expect.stringMatching(/tmp[\\/]storybook[\\/]assets-/), [{ source: 'asset.svg' }]);
		expect(config.stories).toEqual(['../src/**/*.stories.ts', '../docs/**/*.mdx', '../../../libs/group/src/**/*.stories.ts']);
		expect(config.staticDirs).toHaveLength(1);
		expect(config.staticDirs[0].to).toBe('/');
	});

	it('loads an assets plugin exposed through a default export', async () => {
		mocks.tsImport.mockResolvedValue({ default: plugin });

		const config = await StorybookConfigFactory.create(`${workspaceRoot}/.storybook`);

		expect(config.stories).toEqual(['../src/**/*.stories.ts', '../docs/**/*.mdx', '../libs/group/src/**/*.stories.ts']);
		expect(mocks.discoverAssets).toHaveBeenCalledWith(workspaceRoot, ['ui-storybook', 'parent', 'child'], 'storybook');
	});
});
