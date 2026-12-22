/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { join } from 'node:path';

import { generateFiles, type TargetConfiguration, type Tree, updateJson, workspaceRoot, writeJson } from '@nx/devkit';

import { type Project, themeDirectory } from './project.ts';

const templates = join(workspaceRoot, 'tools/nx-plugins/workspace/src/templates');

/** Writes workspace-specific settings on top of the original Nx project. */
export class ProjectConfigurationWriter {
	/** Adds project targets, testing, source headers and optional assets. */
	public static apply(tree: Tree, project: Project): void {
		this.configureTargets(tree, project);
		this.configureTypescript(tree, project);
		this.generateSources(tree, project);
	}

	private static configureTargets(tree: Tree, project: Project): void {
		const { root, app, angular, assets } = project;
		const kind = app ? 'app' : 'lib';
		updateJson(tree, root + '/project.json', (config) => {
			delete config['// targets'];
			const targets = config.targets;
			targets.typecheck = { executor: 'nx:noop', dependsOn: ['typecheck-' + kind, 'typecheck-test'] };
			for (const part of [kind, 'test']) {
				const file = part === 'test' ? 'spec' : part;
				targets['typecheck-' + part] = {
					executor: 'nx:run-commands',
					options: { command: `npx tsc -p {projectRoot}/tsconfig.${file}.json --noEmit` }
				};
			}
			targets.test = { options: { cwd: '.', command: `vitest --config ${root}/vitest.config.mts` } };
			if (angular) targets.stylelint = { executor: 'nx-stylelint:lint' };
			if (app) {
				config.implicitDependencies = ['shared-ui-theme'];
				config.metadata = {
					assets: [
						{ glob: '**/*', input: '{projectRoot}/public', output: '/' },
						{ glob: 'version.json', input: 'tmp/versioning/' + project.project, output: '/', consumers: ['application'] }
					]
				};
				this.configureApplication(targets, project);
			} else if (assets) {
				config.metadata = { assets: [{ glob: '**/*', input: '{projectRoot}/src/assets', output: 'assets/' + project.project }] };
				tree.write(root + '/src/assets/.gitkeep', '');
			}
			return config;
		});
	}
	private static configureTypescript(tree: Tree, project: Project): void {
		const { root, angular, offset, app } = project;
		const kind = app ? 'app' : 'lib';

		updateJson(tree, root + '/tsconfig.json', (config) => {
			if (!angular) delete config.compilerOptions.module;
			config.include = ['src/**/*.ts'];
			return config;
		});
		updateJson(tree, root + '/tsconfig.' + kind + '.json', (config) => {
			config.compilerOptions.types = project.platform === 'node' ? ['node'] : [];
			config.exclude = ['src/**/*.spec.ts', 'src/**/*.test.ts', 'src/test-setup.ts', 'src/**/*.stories.ts'];
			return config;
		});
		writeJson(tree, root + '/tsconfig.spec.json', {
			extends: './tsconfig.json',
			compilerOptions: {
				outDir: offset + 'dist/out-tsc',
				types: ['vitest/globals', 'vitest/importMeta', 'vite/client', 'node', 'vitest']
			},
			files: angular ? ['src/test-setup.ts'] : [],
			include: [offset + 'global.d.ts', 'src/**/*.spec.ts', 'src/**/*.test.ts', 'src/**/*.d.ts']
		});
	}
	private static generateSources(tree: Tree, project: Project): void {
		const { root, angular, app, year } = project;
		const data = { ...project, tmpl: '' };
		if (app) generateFiles(tree, join(templates, 'bootstrap'), root, data);
		generateFiles(tree, join(templates, 'common'), root, data);
		generateFiles(tree, join(templates, angular ? 'angular' : 'typescript'), root, data);
		if (app) generateFiles(tree, join(templates, 'application'), themeDirectory, data);
		for (const { path } of tree.listChanges()) {
			if (!path.startsWith(root + '/') || !/\.(ts|mts|mjs|scss)$/.test(path)) continue;
			const content = tree.read(path, 'utf8');
			if (content === null) continue;
			const header = `/*\n * Copyright (c) ${year}. Frank-Peter Andrä\n * All rights reserved.\n */\n\n`;
			tree.write(path, header + content.replace('@Component({', `/** ${project.className} component. */\n@Component({`));
		}
	}

	private static configureApplication(targets: Record<string, TargetConfiguration>, project: Project): void {
		const build = targets['build'];
		const serve = targets['serve'];
		const options = build.options;
		if (!options || !Array.isArray(options['styles'])) throw new Error('Expected Angular application build options.');
		build.executor = '@application-platform/assets-nx-plugin:application';
		delete options['assets'];
		options['stylePreprocessorOptions'] = { includePaths: ['libs/shared/ui-theme/sass'] };
		options['styles'].push(project.theme);
		serve.executor = '@application-platform/assets-nx-plugin:dev-server';
		serve.options = { ...serve.options, host: '127.0.0.1' };
		serve.dependsOn = ['version-metadata'];
		targets['version-metadata'] = {
			executor: 'nx:run-commands',
			cache: false,
			options: { command: 'node --import tsx tools/versioning/build-metadata.ts ' + project.project, forwardAllArgs: false }
		};
	}
}
