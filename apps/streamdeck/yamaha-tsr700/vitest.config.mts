/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { ModuleKind, ScriptTarget, transpileModule } from 'typescript';
import { mergeConfig } from 'vitest/config';

import { unitProject } from '../../../vitest.project';

export default mergeConfig(unitProject(import.meta.dirname), {
	// Lower action decorators before V8 remaps uncovered modules.
	plugins: [
		{
			name: 'streamdeck-action-decorators',
			enforce: 'pre',
			transform(code: string, id: string) {
				if (!id.endsWith('.action.ts')) return;

				const result = transpileModule(code, {
					fileName: id,
					compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022, sourceMap: true }
				});
				return { code: result.outputText, map: result.sourceMapText };
			}
		}
	],
	test: {
		environment: 'node'
	}
});
