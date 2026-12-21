/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ProjectGraph } from '@nx/devkit';

import type { AssetProject } from './models.ts';

/**
 * Resolves workspace projects and their transitive dependencies.
 */
export class ProjectDependencies {
	/**
	 * Collects the initial projects and all reachable workspace dependencies.
	 *
	 * @param graph Nx project graph.
	 * @param projectNames Initial project names.
	 * @returns Unique workspace projects sorted by name.
	 */
	public static collect(graph: ProjectGraph, projectNames: readonly string[]): AssetProject[] {
		const pending = [...projectNames];
		const visited = new Set<string>();
		const projects: AssetProject[] = [];

		while (pending.length > 0) {
			const name = pending.pop();

			if (name === undefined || visited.has(name) || !Object.hasOwn(graph.nodes, name)) {
				continue;
			}

			visited.add(name);

			projects.push({
				name,
				configuration: graph.nodes[name].data
			});

			for (const { target } of graph.dependencies[name] ?? []) {
				pending.push(target);
			}
		}

		return projects.sort((a, b) => a.name.localeCompare(b.name));
	}
}
