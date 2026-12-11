/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import type { StorybookAssetFile } from '../models.ts';

/**
 * Materializes the discovered assets into a directory.
 *
 * @param outputRoot Absolute output directory.
 * @param assets Discovered asset files.
 * @returns Absolute output directory.
 */
export function materializeStorybookAssets(outputRoot: string, assets: readonly StorybookAssetFile[]): string {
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
