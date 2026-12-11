/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { ProjectConfiguration, ProjectGraph } from '@nx/devkit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { collectProjectDependencies, discoverStorybookProjects, hasStories } from './project-discovery.ts';

describe('Project Discovery', () => {
	let workspaceRoot: string;

	const project: ProjectConfiguration = {
		root: 'libs/example',
		projectType: 'library'
	};

	function createFile(path: string): void {
		const file = join(workspaceRoot, path);

		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, '');
	}

	beforeEach(() => {
		workspaceRoot = mkdtempSync(join(tmpdir(), 'storybook-project-test-'));
	});

	afterEach(() => {
		rmSync(workspaceRoot, {
			recursive: true,
			force: true
		});
	});

	describe('hasStories', () => {
		it('detects TypeScript stories', () => {
			createFile('libs/example/src/button.stories.ts');

			expect(hasStories(workspaceRoot, project)).toBe(true);
		});

		it('detects MDX documentation', () => {
			createFile('libs/example/docs/button.mdx');

			expect(hasStories(workspaceRoot, project)).toBe(true);
		});

		it('ignores regular TypeScript files', () => {
			createFile('libs/example/src/button.component.ts');

			expect(hasStories(workspaceRoot, project)).toBe(false);
		});

		it('ignores unit tests', () => {
			createFile('libs/example/src/button.spec.ts');

			expect(hasStories(workspaceRoot, project)).toBe(false);
		});

		it('returns false for missing directories', () => {
			expect(hasStories(workspaceRoot, project)).toBe(false);
		});

		it.each(['node_modules', 'dist', 'storybook-static', '.angular', '.nx', 'coverage'])('ignores stories in %s', (directory) => {
			createFile(`libs/example/${directory}/button.stories.ts`);

			expect(hasStories(workspaceRoot, project)).toBe(false);
		});
	});

	describe('discoverStorybookProjects', () => {
		it('discovers applications and libraries with stories', () => {
			createFile('libs/example/src/button.stories.ts');
			createFile('apps/example/src/page.stories.ts');

			const result = discoverStorybookProjects(workspaceRoot, {
				'example-lib': project,
				'example-app': {
					root: 'apps/example',
					projectType: 'application'
				}
			});

			expect(result.map(({ name }) => name)).toEqual(['example-app', 'example-lib']);
		});

		it('assigns stories only to the innermost project and detects removal', () => {
			const projects = { parent: project, child: { ...project, root: 'libs/example/child' } };
			const file = 'libs/example/child/src/button.stories.ts';

			createFile(file);
			expect(discoverStorybookProjects(workspaceRoot, projects).map(({ name }) => name)).toEqual(['child']);
			rmSync(join(workspaceRoot, file));
			expect(discoverStorybookProjects(workspaceRoot, projects)).toEqual([]);
		});

		it('excludes projects without stories', () => {
			createFile('libs/example/src/button.component.ts');

			expect(
				discoverStorybookProjects(workspaceRoot, {
					example: project
				})
			).toEqual([]);
		});

		it('excludes the Storybook application itself', () => {
			createFile('apps/ui-storybook/src/smoke.stories.ts');

			expect(
				discoverStorybookProjects(workspaceRoot, {
					'ui-storybook': {
						root: 'apps/ui-storybook',
						projectType: 'application'
					}
				})
			).toEqual([]);
		});

		it('updates discovery when stories are added or removed', () => {
			const projects = { example: project };

			expect(discoverStorybookProjects(workspaceRoot, projects)).toHaveLength(0);

			createFile('libs/example/src/button.stories.ts');

			expect(discoverStorybookProjects(workspaceRoot, projects)).toHaveLength(1);

			rmSync(join(workspaceRoot, 'libs/example/src/button.stories.ts'));

			expect(discoverStorybookProjects(workspaceRoot, projects)).toHaveLength(0);
		});
	});
});

describe('collectProjectDependencies', () => {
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
			unrelated: {
				name: 'unrelated',
				type: 'lib',
				data: { root: 'libs/unrelated' }
			}
		},
		dependencies: {
			app: [{ source: 'app', target: 'a', type: 'static' }],
			a: [{ source: 'a', target: 'b', type: 'static' }],
			b: [
				{ source: 'b', target: 'a', type: 'static' },
				{
					source: 'b',
					target: 'npm:rxjs',
					type: 'static'
				}
			],
			unrelated: []
		}
	};

	it('collects transitive dependencies without cycles', () => {
		expect(collectProjectDependencies(graph, ['app']).map(({ name }) => name)).toEqual(['a', 'app', 'b']);
	});

	it('ignores unknown projects', () => {
		expect(collectProjectDependencies(graph, ['unknown'])).toEqual([]);
	});

	it('deduplicates initial projects', () => {
		expect(collectProjectDependencies(graph, ['app', 'a', 'b']).map(({ name }) => name)).toEqual(['a', 'app', 'b']);
	});
});
