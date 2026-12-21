/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ProjectGraph } from '@nx/devkit';
import { describe, expect, it } from 'vitest';

import { ProjectDependencies } from './project-dependencies.ts';

describe('ProjectDependencies', () => {
	const graph: ProjectGraph = {
		nodes: {
			app: {
				name: 'app',
				type: 'app',
				data: { root: 'apps/app' }
			},
			a: {
				name: 'a',
				type: 'lib',
				data: { root: 'libs/a' }
			},
			b: {
				name: 'b',
				type: 'lib',
				data: { root: 'libs/b' }
			},
			theme: {
				name: 'theme',
				type: 'lib',
				data: { root: 'libs/theme' }
			},
			unrelated: {
				name: 'unrelated',
				type: 'lib',
				data: { root: 'libs/unrelated' }
			}
		},
		dependencies: {
			app: [
				{ source: 'app', target: 'a', type: 'static' },
				{ source: 'app', target: 'theme', type: 'implicit' }
			],
			a: [{ source: 'a', target: 'b', type: 'dynamic' }],
			b: [
				{ source: 'b', target: 'a', type: 'static' },
				{ source: 'b', target: 'npm:rxjs', type: 'static' }
			],
			theme: [],
			unrelated: []
		}
	};

	describe('collect', () => {
		it('returns an empty array without initial projects', () => {
			expect(ProjectDependencies.collect(graph, [])).toEqual([]);
		});

		it('includes the initial project without dependencies', () => {
			expect(ProjectDependencies.collect(graph, ['theme'])).toEqual([
				{
					name: 'theme',
					configuration: graph.nodes['theme'].data
				}
			]);
		});

		it('collects static, dynamic and implicit dependencies', () => {
			const projects = ProjectDependencies.collect(graph, ['app']);

			expect(projects.map(({ name }) => name)).toEqual(['a', 'app', 'b', 'theme']);
		});

		it('handles cyclic dependencies', () => {
			const projects = ProjectDependencies.collect(graph, ['a']);

			expect(projects.map(({ name }) => name)).toEqual(['a', 'b']);
		});

		it('ignores external npm dependencies', () => {
			const projects = ProjectDependencies.collect(graph, ['b']);

			expect(projects.map(({ name }) => name)).not.toContain('npm:rxjs');
		});

		it('ignores unknown projects', () => {
			expect(ProjectDependencies.collect(graph, ['unknown'])).toEqual([]);
		});

		it('deduplicates initial projects and their dependencies', () => {
			const projects = ProjectDependencies.collect(graph, ['app', 'a', 'b', 'app', 'theme']);

			expect(projects.map(({ name }) => name)).toEqual(['a', 'app', 'b', 'theme']);
		});

		it('collects multiple independent project trees', () => {
			const projects = ProjectDependencies.collect(graph, ['app', 'unrelated']);

			expect(projects.map(({ name }) => name)).toEqual(['a', 'app', 'b', 'theme', 'unrelated']);
		});

		it('collects projects without a dependency entry', () => {
			const graphWithoutDependencies: ProjectGraph = {
				nodes: graph.nodes,
				dependencies: {}
			};

			const projects = ProjectDependencies.collect(graphWithoutDependencies, ['app']);

			expect(projects.map(({ name }) => name)).toEqual(['app']);
		});

		it('returns the original project configuration', () => {
			const projects = ProjectDependencies.collect(graph, ['theme']);

			expect(projects[0].configuration).toBe(graph.nodes['theme'].data);
		});
	});
});
