/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { posix, resolve } from 'node:path';

import type { ProjectGraph } from '@nx/devkit';

import { ProductFiles } from '../nx-plugins/storybook/src/product-files';

import { closure } from './version-rules';

type NxGraphApi = Pick<typeof import('@nx/devkit'), 'readCachedProjectGraph' | 'createProjectGraphAsync'>;

/** Scope local changes to the same dependency closure used by the Angular asset executor. */
export class BuildInputs {
	/** The packaging workflow executes the script from a separate automation checkout. */
	public static async current(app: string, graphApi?: NxGraphApi): Promise<(path: string) => boolean> {
		if (!existsSync('nx.json')) return (path) => !ProductFiles.isStorybook(path);
		const nx: NxGraphApi = graphApi ?? createRequire(resolve('package.json'))('@nx/devkit');
		const graph = process.env['NX_TASK_TARGET_PROJECT'] === app ? nx.readCachedProjectGraph() : await nx.createProjectGraphAsync();
		const production = JSON.parse(readFileSync('nx.json', 'utf8')).namedInputs?.production ?? [];
		return this.forProject(graph, app, production);
	}

	/** Unknown workspace files stay in scope to avoid dropping shared configuration. */
	public static forProject(graph: ProjectGraph, app: string, production: unknown[]): (path: string) => boolean {
		if (!graph.nodes[app]) throw new Error('Unknown application: ' + app);
		const edges = new Map(
			Object.entries(graph.dependencies).map(
				([name, dependencies]) => [name, new Set(dependencies.map(({ target }) => target))] as const
			)
		);
		const included = closure([app], edges);
		const projects = Object.values(graph.nodes).sort((a, b) => b.data.root.length - a.data.root.length);
		const assets = projects.filter((node) => included.has(node.name)).flatMap((node) => ProductFiles.assets(node.data));
		const exclude = '!{projectRoot}/';
		const patterns = production
			.filter((p): p is string => typeof p === 'string' && p.startsWith(exclude))
			.map((p) => p.slice(exclude.length));

		return (path) => {
			if (ProductFiles.matches(path, assets)) return true;
			if (ProductFiles.isStorybook(path)) return false;
			const owner = projects.find(({ data }) => path.startsWith(data.root + '/'));
			if (!owner || path.startsWith('tools/') || path.startsWith('scripts/')) return true;
			if (!included.has(owner.name)) return false;
			if (ProductFiles.isPublishedMdx(path)) return true;
			const relative = path.slice(owner.data.root.length + 1);
			return !patterns.some((pattern) => posix.matchesGlob(relative, pattern));
		};
	}
}
