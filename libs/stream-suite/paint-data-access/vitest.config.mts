/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';

import angular from '@analogjs/vite-plugin-angular';
import { mergeConfig } from 'vitest/config';

import { unitProject } from '../../../vitest.project';

export default mergeConfig(unitProject(import.meta.dirname), {
	plugins: [angular()],
	test: {
		environment: 'jsdom',
		setupFiles: [resolve(import.meta.dirname, '../../../vitest.setup.ts')]
	}
});
