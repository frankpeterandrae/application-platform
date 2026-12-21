/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export const STORYBOOK_PROJECT_NAME = 'ui-storybook';

export const STORYBOOK_STORY_PATTERNS = ['**/*.stories.ts', '**/*.mdx'] as const;

export interface StorybookStaticDirectory {
	from: string;
	to: string;
}
