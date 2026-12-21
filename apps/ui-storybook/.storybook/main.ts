/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';

import type { StorybookConfig } from '@storybook/angular-vite';
import remarkGfm from 'remark-gfm';
import { mergeConfig } from 'vite';

// eslint-disable-next-line @nx/enforce-module-boundaries
import { StorybookConfigFactory, type DynamicStorybookConfig } from '../../../tools/nx-plugins/storybook/src/storybook-config';

// Nx loads this file while building the graph. Resolve it only when Storybook applies the presets.
let dynamicConfig: Promise<DynamicStorybookConfig> | undefined;

const getDynamicConfig = (): Promise<DynamicStorybookConfig> => (dynamicConfig ??= StorybookConfigFactory.create(import.meta.dirname));

const config: StorybookConfig = {
	framework: {
		name: '@storybook/angular-vite',
		options: {
			inlineStylesExtension: 'scss'
		}
	},
	stories: async () => (await getDynamicConfig()).stories,
	addons: [
		{
			name: '@storybook/addon-docs',
			options: {
				mdxPluginOptions: {
					mdxCompileOptions: {
						remarkPlugins: [remarkGfm]
					}
				}
			}
		},
		'@storybook/addon-a11y',
		'@storybook/addon-vitest'
	],
	viteFinal: (config) =>
		mergeConfig(config, {
			resolve: {
				tsconfigPaths: true
			},
			css: {
				preprocessorOptions: {
					scss: {
						loadPaths: [resolve(import.meta.dirname, '../../../libs/shared/ui-theme/sass')]
					}
				}
			}
		}),
	staticDirs: async () => (await getDynamicConfig()).staticDirs
};

export default config;
