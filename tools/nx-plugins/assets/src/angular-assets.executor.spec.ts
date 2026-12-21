/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';

import { type ExecutorContext, type ProjectConfiguration, runExecutor } from '@nx/devkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AngularAssetsExecutor } from './angular-assets.executor.ts';

vi.mock('@nx/devkit', () => ({
	runExecutor: vi.fn()
}));

describe('AngularAssetsExecutor', () => {
	const workspaceRoot = resolve('workspace');

	function createContext(targetName: string): ExecutorContext {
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
					executor: '@application-platform/assets-nx-plugin:application'
				},
				serve: {
					executor: '@application-platform/assets-nx-plugin:dev-server'
				}
			}
		};

		return {
			root: workspaceRoot,
			cwd: workspaceRoot,
			projectName: 'example',
			targetName,
			configurationName: 'development',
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

	async function* createResults() {
		yield { success: true };
	}

	beforeEach(() => {
		vi.resetAllMocks();

		vi.mocked(runExecutor).mockResolvedValue(createResults());
	});

	it('delegates builds to the Angular application executor', async () => {
		const context = createContext('build');
		const options = {
			optimization: false
		};

		const executor = AngularAssetsExecutor.run(options, context);

		await executor.next();

		expect(runExecutor).toHaveBeenCalledWith(
			{
				project: 'example',
				target: 'build',
				configuration: 'development'
			},
			options,
			expect.objectContaining({
				target: expect.objectContaining({
					executor: '@angular/build:application'
				})
			})
		);
	});

	it('delegates serving to the Angular dev-server executor', async () => {
		const context = createContext('serve');
		const options = {
			port: 4230,
			buildTarget: 'example:build:development'
		};

		const executor = AngularAssetsExecutor.run(options, context);

		await executor.next();

		expect(runExecutor).toHaveBeenCalledWith(
			{
				project: 'example',
				target: 'serve',
				configuration: 'development'
			},
			options,
			expect.objectContaining({
				target: expect.objectContaining({
					executor: '@angular/build:dev-server'
				})
			})
		);
	});

	it('prevents supplied assets from overriding resolved assets', async () => {
		const context = createContext('build');
		const options = {
			assets: ['obsolete-assets'],
			optimization: false
		};

		const executor = AngularAssetsExecutor.run(options, context);

		await executor.next();

		const [, overrides, configured] = vi.mocked(runExecutor).mock.calls[0];

		expect(overrides).toEqual({
			optimization: false
		});

		expect(configured.target?.options?.['assets']).toEqual([
			{
				glob: '**/*',
				input: 'apps/example/public',
				output: '/'
			}
		]);

		expect(options.assets).toEqual(['obsolete-assets']);
	});

	it('forwards all executor results', async () => {
		async function* results() {
			yield { success: false };
			yield { success: true, baseUrl: 'http://localhost:4230' };
		}

		vi.mocked(runExecutor).mockResolvedValue(results());

		const context = createContext('serve');
		const received = [];

		for await (const result of AngularAssetsExecutor.run({}, context)) {
			received.push(result);
		}

		expect(received).toEqual([{ success: false }, { success: true, baseUrl: 'http://localhost:4230' }]);
	});

	it('propagates executor errors', async () => {
		const context = createContext('build');

		vi.mocked(runExecutor).mockRejectedValue(new Error('Angular build failed.'));

		const executor = AngularAssetsExecutor.run({}, context);

		await expect(executor.next()).rejects.toThrow('Angular build failed.');
	});

	it('rejects unsupported targets before invoking Angular', async () => {
		const context = createContext('test');

		const executor = AngularAssetsExecutor.run({}, context);

		await expect(executor.next()).rejects.toThrow('Expected a project with a build or serve target.');

		expect(runExecutor).not.toHaveBeenCalled();
	});
});
