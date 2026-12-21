/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { relative } from 'node:path';

import type { ProjectGraph } from '@nx/devkit';

import { AssetDiscovery } from './asset-discovery.ts';
import { type AngularAsset, AssetConsumer } from './models.ts';
import { ProjectDependencies } from './project-dependencies.ts';

/**
 * Creates Angular asset configurations from Nx project metadata.
 */
export class AngularAssets {
	/**
	 * Resolves application assets and assets of transitive workspace dependencies.
	 *
	 * @param workspaceRoot Absolute workspace root.
	 * @param graph Nx project graph.
	 * @param projectName Angular application project name.
	 * @returns Angular-compatible asset declarations.
	 */
	public static resolve(workspaceRoot: string, graph: ProjectGraph, projectName: string): AngularAsset[] {
		if (!Object.hasOwn(graph.nodes, projectName)) {
			throw new Error(`Unknown Nx project "${projectName}".`);
		}

		const projects = ProjectDependencies.collect(graph, [projectName]);

		return projects.flatMap((project) =>
			AssetDiscovery.resolveProjectAssets(workspaceRoot, project, AssetConsumer.APPLICATION).map(
				({ glob, input, output, ignore }) => ({
					glob,
					input: relative(workspaceRoot, input).replaceAll('\\', '/') || '.',
					output: output === '.' ? '/' : output,
					...(ignore === undefined ? {} : { ignore: [...ignore] })
				})
			)
		);
	}
}
