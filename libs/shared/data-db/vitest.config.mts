/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';

import angular from '@analogjs/vite-plugin-angular';
import { mergeConfig } from 'vitest/config';

import { unitProject } from '../../../vitest.project';

export default mergeConfig(unitProject(import.meta.dirname), {
	server: {
		fs: {
			allow: [resolve(process.cwd(), '.')]
		}
	},
	plugins: [angular()],
	test: {
		environment: 'jsdom',
		setupFiles: ['./src/test-setup.ts', resolve(process.cwd(), 'vitest.setup.ts')]
	}
});
