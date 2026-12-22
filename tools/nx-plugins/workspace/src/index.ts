/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { applicationGenerator, E2eTestRunner, libraryGenerator, UnitTestRunner } from '@nx/angular/generators';
import { formatFiles, type GeneratorCallback, type Tree } from '@nx/devkit';
import { libraryGenerator as jsLibraryGenerator } from '@nx/js';

import { ProjectConfigurationWriter } from './configuration.ts';
import {
	type AngularLibraryOptions,
	type ApplicationOptions,
	type ProjectOptions,
	type TypeScriptLibraryOptions,
	WorkspaceProject
} from './project.ts';

/** Composes Nx scaffolding with the conventions of this workspace. */
class WorkspaceGenerators {
	/** Creates a TypeScript library. */
	public static typescript(tree: Tree, options: TypeScriptLibraryOptions): Promise<GeneratorCallback> {
		return WorkspaceGenerators.generate(tree, options);
	}

	/** Creates an Angular library. */
	public static angular(tree: Tree, options: AngularLibraryOptions): Promise<GeneratorCallback> {
		return WorkspaceGenerators.generate(tree, options);
	}

	/** Creates an Angular application. */
	public static application(tree: Tree, options: ApplicationOptions): Promise<GeneratorCallback> {
		return WorkspaceGenerators.generate(tree, options);
	}

	private static async generate(tree: Tree, options: ProjectOptions): Promise<GeneratorCallback> {
		const project = WorkspaceProject.resolve(tree, options);
		const common = {
			name: project.project,
			directory: project.root,
			tags: project.tags.join(','),
			skipPackageJson: true,
			skipFormat: true,
			strict: true,
			linter: 'none' as const
		};
		const angular = {
			...common,
			prefix: project.prefix,
			style: 'scss' as const,
			standalone: true,
			skipTests: true,
			unitTestRunner: UnitTestRunner.None
		};

		// Angular init adds defaults for its own builder. This workspace uses the asset executors.
		const nxJson = tree.read('nx.json', 'utf8');
		let callback;
		if ('port' in options) {
			callback = await applicationGenerator(tree, {
				...angular,
				port: options.port,
				e2eTestRunner: E2eTestRunner.None,
				minimal: true,
				routing: true,
				zoneless: true,
				bundler: 'esbuild'
			});
		} else if ('prefix' in options) {
			callback = await libraryGenerator(tree, {
				...angular,
				importPath: project.importPath,
				selector: `${options.prefix}-${options.name}`
			});
		} else {
			callback = await jsLibraryGenerator(tree, {
				...common,
				importPath: project.importPath,
				minimal: true,
				useProjectJson: true,
				bundler: 'none',
				unitTestRunner: 'none'
			});
		}
		if (nxJson && tree.read('nx.json', 'utf8') !== nxJson) tree.write('nx.json', nxJson);

		ProjectConfigurationWriter.apply(tree, project);
		await formatFiles(tree);
		return callback;
	}
}

export const typescriptLibrary = WorkspaceGenerators.typescript;
export const angularLibrary = WorkspaceGenerators.angular;
export const angularApplication = WorkspaceGenerators.application;
