/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/angular-vite';
import { mergeConfig } from 'vite';

// eslint-disable-next-line @nx/enforce-module-boundaries
import tsconfig from '../../../tsconfig.base.json' with { type: 'json' };

const config: StorybookConfig = {
	framework: '@storybook/angular-vite',
	addons: ['@storybook/addon-a11y', '@storybook/addon-vitest', '@storybook/addon-docs'],
	stories: ['../stories/how-to-use.mdx', '../stories/*.stories.ts'],
	staticDirs: [{ from: '../../../libs/shared/ui-theme/src/assets', to: '/assets/theme' }],
	viteFinal: (config) =>
		mergeConfig(config, {
			resolve: {
				alias: Object.fromEntries(
					Object.entries(tsconfig.compilerOptions.paths).map(([name, [path]]) => [
						name,
						fileURLToPath(new URL('../../../' + path, import.meta.url))
					])
				)
			},
			css: {
				preprocessorOptions: {
					scss: { loadPaths: [fileURLToPath(new URL('../../../libs/shared/ui-theme/sass', import.meta.url))] }
				}
			}
		})
};

export default config;
