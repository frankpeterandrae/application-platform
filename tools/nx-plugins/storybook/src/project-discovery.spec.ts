/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { ProjectConfiguration } from '@nx/devkit';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { StorybookProjectDiscovery } from './project-discovery.ts';

describe('StorybookProjectDiscovery', () => {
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

			expect(StorybookProjectDiscovery.hasStories(workspaceRoot, project)).toBe(true);
		});

		it('detects MDX documentation', () => {
			createFile('libs/example/docs/button.mdx');

			expect(StorybookProjectDiscovery.hasStories(workspaceRoot, project)).toBe(true);
		});

		it('keeps published MDX out of discovery and mixed story patterns', () => {
			const library = {
				...project,
				metadata: {
					assets: [
						{ input: '{projectRoot}/manual', glob: '**/*.mdx', output: 'guide', ignore: ['internal/**'] },
						{ input: '{projectRoot}/examples', glob: '**/*', output: 'examples', consumers: ['storybook'] }
					]
				}
			};
			for (const file of ['public/a.mdx', 'src/assets/b.mdx', 'manual/c.mdx']) createFile('libs/example/' + file);
			expect(StorybookProjectDiscovery.hasStories(workspaceRoot, library)).toBe(false);
			createFile('libs/example/manual/internal/readme.mdx');
			createFile('libs/example/examples/demo.mdx');
			expect(StorybookProjectDiscovery.patterns(workspaceRoot, library, [library])).toEqual([
				'**/*.stories.ts',
				'examples/demo.mdx',
				'manual/internal/readme.mdx'
			]);
		});

		it('ignores regular TypeScript files', () => {
			createFile('libs/example/src/button.component.ts');

			expect(StorybookProjectDiscovery.hasStories(workspaceRoot, project)).toBe(false);
		});

		it('ignores unit tests', () => {
			createFile('libs/example/src/button.spec.ts');

			expect(StorybookProjectDiscovery.hasStories(workspaceRoot, project)).toBe(false);
		});

		it('returns false for missing directories', () => {
			expect(StorybookProjectDiscovery.hasStories(workspaceRoot, project)).toBe(false);
		});

		it.each(['node_modules', 'dist', 'storybook-static', '.angular', '.nx', 'coverage'])('ignores stories in %s', (directory) => {
			createFile(`libs/example/${directory}/button.stories.ts`);

			expect(StorybookProjectDiscovery.hasStories(workspaceRoot, project)).toBe(false);
		});
	});

	describe('discover', () => {
		it('discovers applications and libraries with stories', () => {
			createFile('libs/example/src/button.stories.ts');
			createFile('apps/example/src/page.stories.ts');

			const result = StorybookProjectDiscovery.discover(workspaceRoot, {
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
			expect(StorybookProjectDiscovery.discover(workspaceRoot, projects).map(({ name }) => name)).toEqual(['child']);
			rmSync(join(workspaceRoot, file));
			expect(StorybookProjectDiscovery.discover(workspaceRoot, projects)).toEqual([]);
		});

		it('excludes projects without stories', () => {
			createFile('libs/example/src/button.component.ts');

			expect(
				StorybookProjectDiscovery.discover(workspaceRoot, {
					example: project
				})
			).toEqual([]);
		});

		it('excludes the Storybook application itself', () => {
			createFile('apps/ui-storybook/src/smoke.stories.ts');

			expect(
				StorybookProjectDiscovery.discover(workspaceRoot, {
					'ui-storybook': {
						root: 'apps/ui-storybook',
						projectType: 'application'
					}
				})
			).toEqual([]);
		});

		it('updates discovery when stories are added or removed', () => {
			const projects = { example: project };

			expect(StorybookProjectDiscovery.discover(workspaceRoot, projects)).toHaveLength(0);

			createFile('libs/example/src/button.stories.ts');

			expect(StorybookProjectDiscovery.discover(workspaceRoot, projects)).toHaveLength(1);

			rmSync(join(workspaceRoot, 'libs/example/src/button.stories.ts'));

			expect(StorybookProjectDiscovery.discover(workspaceRoot, projects)).toHaveLength(0);
		});
	});
});
