/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ExecutorContext, runExecutor } from '@nx/devkit';

import { AngularAssetContext } from './angular-asset-context.ts';

/**
 * Delegates Angular builds and development servers to their original
 * executors with dynamically resolved workspace assets.
 */
export class AngularAssetsExecutor {
	/**
	 * Executes the configured Angular target.
	 *
	 * @param options Angular executor options.
	 * @param context Original Nx executor context.
	 * @yields Results emitted by the Angular executor.
	 */
	public static async *run(options: Record<string, unknown>, context: ExecutorContext): AsyncGenerator<{ success: boolean }> {
		const configured = AngularAssetContext.create(context);
		const { projectName: project, targetName: target, configurationName: configuration } = configured;

		if (!project || !target) {
			throw new Error('Missing Angular executor target.');
		}

		const overrides = { ...options };

		delete overrides['assets'];

		yield* await runExecutor<{ success: boolean }>(
			{
				project,
				target,
				configuration
			},
			overrides,
			configured
		);
	}
}

export default AngularAssetsExecutor.run;
