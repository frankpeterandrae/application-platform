/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { relative, resolve } from 'node:path';

import { defineConfig } from 'vitest/config';

export function unitProject(root: string, extraTests: string[] = [], extraSources: string[] = []) {
	const project = relative(import.meta.dirname, root);
	const outputDir = resolve(import.meta.dirname, 'test-result', project);
	return defineConfig({
		root,
		cacheDir: resolve(import.meta.dirname, 'node_modules/.vite', project),
		resolve: { tsconfigPaths: true },
		test: {
			name: project.replaceAll('\\', '/'),
			globals: true,
			reporters: ['default', ['html', { outputDir }]],
			include: ['src/**/*.spec.ts', 'src/**/*.test.ts', ...extraTests],
			coverage: {
				reportsDirectory: resolve(outputDir, 'coverage'),
				provider: 'v8',
				reporter: ['html', 'text', 'lcov'],
				include: ['src/**/*.ts', ...extraSources],
				exclude: [
					'**/*.spec.ts',
					'**/*.test.ts',
					'**/integration-test.ts',
					'src/**/*.stories.ts',
					'**/test-setup.ts',
					'src/index.ts',
					'src/**/*.model.ts',
					'src/main.ts'
				]
			}
		}
	});
}
