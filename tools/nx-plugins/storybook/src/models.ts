/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ProjectConfiguration } from '@nx/devkit';

export const STORYBOOK_PROJECT_NAME = 'ui-storybook';

export const STORYBOOK_STORY_PATTERNS = ['**/*.stories.ts', '**/*.mdx'] as const;

export interface StorybookProject {
	name: string;
	configuration: ProjectConfiguration;
}

export interface StorybookAsset {
	glob: string;
	input: string;
	output: string;
	ignore?: string[];
}

export interface StorybookStaticDirectory {
	from: string;
	to: string;
}

export interface ResolvedStorybookAsset extends StorybookAsset {
	projectName: string;
}

export interface StorybookAssetFile {
	projectName: string;
	source: string;
	destination: string;
}
