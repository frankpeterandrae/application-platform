/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import type { ProjectAssetFile } from '@application-platform/assets-nx-plugin';

/**
 * Materializes discovered assets for Storybook.
 */
export class StorybookAssetMaterializer {
	/**
	 * Copies discovered assets into the output directory.
	 *
	 * @param outputRoot Absolute output directory.
	 * @param assets Discovered asset files.
	 * @returns Absolute output directory.
	 */
	public static materialize(outputRoot: string, assets: readonly ProjectAssetFile[]): string {
		rmSync(outputRoot, {
			recursive: true,
			force: true
		});

		mkdirSync(outputRoot, {
			recursive: true
		});

		for (const asset of assets) {
			const destination = resolve(outputRoot, asset.destination);

			mkdirSync(dirname(destination), {
				recursive: true
			});

			copyFileSync(asset.source, destination);
		}

		return outputRoot;
	}
}
