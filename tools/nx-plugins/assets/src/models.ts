/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ProjectConfiguration } from '@nx/devkit';

/**
 * Supported consumers of project assets.
 */
export const AssetConsumer = {
	APPLICATION: 'application',
	STORYBOOK: 'storybook'
} as const;

export type AssetConsumer = (typeof AssetConsumer)[keyof typeof AssetConsumer];

/**
 * Nx project participating in asset discovery.
 */
export interface AssetProject {
	name: string;
	configuration: ProjectConfiguration;
}

/**
 * Asset declaration within the project's metadata.
 */
export interface ProjectAsset {
	glob: string;
	input: string;
	output: string;
	ignore?: string[];
	consumers?: AssetConsumer[];
}

/**
 * Asset declaration with resolved filesystem paths.
 */
export interface ResolvedProjectAsset extends ProjectAsset {
	projectName: string;
}

/**
 * Individual file mapped to its destination.
 */
export interface ProjectAssetFile {
	projectName: string;
	source: string;
	destination: string;
}

/**
 * Asset configuration passed to the Angular application builder.
 */
export type AngularAsset = Pick<ProjectAsset, 'glob' | 'input' | 'output' | 'ignore'>;
