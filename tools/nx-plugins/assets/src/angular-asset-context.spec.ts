/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';

import type { ExecutorContext, ProjectConfiguration } from '@nx/devkit';
import { describe, expect, it } from 'vitest';

import { AngularAssetContext } from './angular-asset-context.ts';

describe('AngularAssetContext', () => {
	const workspaceRoot = resolve('workspace');

	function createContext(targetName = 'build'): ExecutorContext {
		const project: ProjectConfiguration = {
			root: 'apps/example',
			projectType: 'application',
			metadata: {
				assets: [
					{
						glob: '**/*',
						input: '{projectRoot}/public',
						output: '/'
					}
				]
			},
			targets: {
				build: {
					executor: '@application-platform/assets-nx-plugin:application',
					defaultConfiguration: 'production',
					dependsOn: ['version-metadata'],
					options: {
						outputPath: 'dist/apps/example',
						browser: 'apps/example/src/main.ts'
					},
					configurations: {
						production: {
							optimization: true
						},
						development: {
							optimization: false
						}
					}
				},
				serve: {
					executor: '@application-platform/assets-nx-plugin:dev-server',
					defaultConfiguration: 'development',
					continuous: true,
					options: {
						port: 4200,
						host: '127.0.0.1'
					},
					configurations: {
						development: {
							buildTarget: 'example:build:development'
						}
					}
				},
				test: {
					executor: 'nx:run-commands'
				}
			}
		};

		return {
			root: workspaceRoot,
			cwd: workspaceRoot,
			projectName: 'example',
			targetName,
			target: project.targets?.[targetName],
			isVerbose: false,
			nxJsonConfiguration: {},
			projectsConfigurations: {
				version: 2,
				projects: {
					example: project
				}
			},
			projectGraph: {
				nodes: {
					example: {
						name: 'example',
						type: 'app',
						data: project
					}
				},
				dependencies: {
					example: []
				}
			}
		};
	}

	describe('create', () => {
		it('restores the Angular application builder', () => {
			const context = createContext();
			const result = AngularAssetContext.create(context);

			expect(result.target?.executor).toBe('@angular/build:application');
		});

		it('injects resolved assets into the build options', () => {
			const context = createContext();
			const result = AngularAssetContext.create(context);

			expect(result.target?.options?.['assets']).toEqual([
				{
					glob: '**/*',
					input: 'apps/example/public',
					output: '/'
				}
			]);
		});

		it('preserves existing build options', () => {
			const context = createContext();
			const result = AngularAssetContext.create(context);

			expect(result.target?.options).toMatchObject({
				outputPath: 'dist/apps/example',
				browser: 'apps/example/src/main.ts'
			});
		});

		it('preserves build configurations and dependencies', () => {
			const context = createContext();
			const result = AngularAssetContext.create(context);

			expect(result.target?.configurations).toEqual(context.target?.configurations);
			expect(result.target?.defaultConfiguration).toBe('production');
			expect(result.target?.dependsOn).toEqual(['version-metadata']);
		});

		it('restores the Angular dev-server builder', () => {
			const context = createContext('serve');
			const result = AngularAssetContext.create(context);

			expect(result.target?.executor).toBe('@angular/build:dev-server');
		});

		it('also configures the application builder when serving', () => {
			const context = createContext('serve');
			const result = AngularAssetContext.create(context);

			const build = result.projectGraph.nodes['example'].data.targets?.['build'];

			expect(build?.executor).toBe('@angular/build:application');
			expect(build?.options?.['assets']).toEqual([
				{
					glob: '**/*',
					input: 'apps/example/public',
					output: '/'
				}
			]);
		});

		it('preserves dev-server options and configurations', () => {
			const context = createContext('serve');
			const result = AngularAssetContext.create(context);

			expect(result.target?.options).toEqual({
				port: 4200,
				host: '127.0.0.1'
			});

			expect(result.target?.continuous).toBe(true);
			expect(result.target?.configurations).toEqual(context.target?.configurations);
		});

		it('updates both project configuration representations', () => {
			const context = createContext();
			const result = AngularAssetContext.create(context);

			const project = result.projectsConfigurations.projects['example'];
			const graphProject = result.projectGraph.nodes['example'].data;

			expect(project.targets?.['build']).toEqual(graphProject.targets?.['build']);
			expect(project.targets?.['build']?.executor).toBe('@angular/build:application');
		});

		it('preserves unrelated targets', () => {
			const context = createContext();
			const result = AngularAssetContext.create(context);

			expect(result.projectGraph.nodes['example'].data.targets?.['test']).toEqual({
				executor: 'nx:run-commands'
			});
		});

		it.each(['build', 'serve'])('does not mutate the original context for %s', (targetName) => {
			const context = createContext(targetName);
			const original = structuredClone(context);

			const result = AngularAssetContext.create(context);

			expect(context).toEqual(original);
			expect(result).not.toBe(context);
			expect(result.projectGraph).not.toBe(context.projectGraph);
			expect(result.projectsConfigurations).not.toBe(context.projectsConfigurations);
		});

		it('rejects a missing project name', () => {
			const context = createContext();
			context.projectName = undefined;

			expect(() => AngularAssetContext.create(context)).toThrow('Expected a project with a build or serve target.');
		});

		it('rejects unsupported targets', () => {
			const context = createContext('test');

			expect(() => AngularAssetContext.create(context)).toThrow('Expected a project with a build or serve target.');
		});

		it('rejects a missing build target', () => {
			const context = createContext();

			delete context.projectGraph.nodes['example'].data.targets?.['build'];

			expect(() => AngularAssetContext.create(context)).toThrow('Missing Angular build target.');
		});

		it('rejects a missing serve target', () => {
			const context = createContext('serve');

			delete context.projectGraph.nodes['example'].data.targets?.['serve'];

			expect(() => AngularAssetContext.create(context)).toThrow('Missing Angular serve target.');
		});
	});
});
