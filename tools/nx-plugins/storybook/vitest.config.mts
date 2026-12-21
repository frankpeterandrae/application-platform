/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: {
		tsconfigPaths: true
	},
	test: {
		environment: 'node',
		include: ['tools/nx-plugins/storybook/src/**/*.spec.ts']
	}
});
