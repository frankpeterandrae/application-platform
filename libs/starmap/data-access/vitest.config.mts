/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { resolve } from 'node:path';
import { mergeConfig } from 'vitest/config';

import { unitProject } from '../../../vitest.project';

export default mergeConfig(unitProject(import.meta.dirname), {
	test: {
		environment: 'jsdom',
		setupFiles: ['./src/test-setup.ts']
	}
});
