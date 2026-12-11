/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { storybookAngularVitest } from '@storybook/angular-vite/vitest';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	root: import.meta.dirname,
	cacheDir: resolve(import.meta.dirname, '../../node_modules/.vite/apps/ui-storybook'),
	plugins: [
		storybookAngularVitest({
			zoneless: true,
			stylePreprocessorOptions: {
				includePaths: [resolve(import.meta.dirname, '../../libs/shared/ui-theme/sass')]
			}
		}),
		storybookTest({
			configDir: resolve(import.meta.dirname, '.storybook'),
			storybookUrl: 'http://localhost:6006'
		})
	],
	resolve: {
		tsconfigPaths: true
	},
	test: {
		name: 'storybook',
		browser: {
			enabled: true,
			headless: true,
			provider: playwright(),
			instances: [{ browser: 'chromium' }]
		}
	}
});
