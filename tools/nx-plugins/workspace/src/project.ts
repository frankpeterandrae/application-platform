/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { getProjects, names, offsetFromRoot, readJson, type Tree } from '@nx/devkit';

interface Options {
	name: string;
	scope: string;
}

export interface TypeScriptLibraryOptions extends Options {
	platform: 'agnostic' | 'browser' | 'node';
	type: string;
}

export interface AngularLibraryOptions extends Options {
	type: string;
	prefix: string;
	assets?: boolean;
}

export interface ApplicationOptions extends Options {
	prefix: string;
	port: number;
}

export type ProjectOptions = ApplicationOptions | AngularLibraryOptions | TypeScriptLibraryOptions;

export const themeDirectory = 'libs/shared/ui-theme/src/lib/theme/themes';

/** Derives the project identity and checks the entire destination before Nx writes files. */
export class WorkspaceProject {
	/** Validates CLI and programmatic input, including names outside the destination directory. */
	public static resolve(tree: Tree, options: ProjectOptions): Project {
		const { scope, name } = options;
		const app = 'port' in options;
		const angular = 'prefix' in options;
		const prefix = angular ? options.prefix : '';
		const platform = 'platform' in options ? options.platform : 'browser';
		const type = app ? 'ui-app' : options.type;

		for (const segment of [scope, name, type, platform, ...(angular ? [prefix] : [])]) {
			if (typeof segment !== 'string' || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(segment)) {
				throw new Error(`Expected a kebab-case name, received "${segment}".`);
			}
		}

		const folder = scope === 'z21' ? 'z21-suite' : scope === 'stream' ? 'stream-overlay' : scope;
		const project = app ? name : `${scope}-${name}`;
		const root = app ? `apps/${name}` : `libs/${folder}/${name}`;
		const importPath = `@application-platform/${project}`;
		const theme = `${themeDirectory}/${name}-theme.scss`;
		const palette = `${themeDirectory}/palettes/_${name}.scss`;
		const paths = readJson(tree, 'tsconfig.base.json').compilerOptions.paths ?? {};
		const projects = getProjects(tree);

		if (projects.has(project) || Object.hasOwn(paths, importPath)) {
			throw new Error(`Project name or import alias already exists: ${project}`);
		}

		for (const path of app ? [root, theme, palette] : [root]) {
			if (tree.exists(path) || tree.children(path).length) {
				throw new Error(`Destination already exists: ${path}`);
			}
		}

		for (const [existing, config] of projects) {
			if (config.root === root || root.startsWith(config.root + '/') || config.root.startsWith(root + '/')) {
				throw new Error(`Project root overlaps with ${existing}: ${root}`);
			}
			if (app && config.targets?.['serve']?.options?.['port'] === options.port) {
				throw new Error(`Port ${options.port} is configured for ${existing}.`);
			}
		}
		if (app && (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535)) {
			throw new Error('Expected an integer port between 1 and 65535.');
		}

		const tags = [`type:${type}`, `scope:${scope}`, `platform:${platform}`];
		if (app) tags.push('release:app');
		return {
			app,
			angular,
			project,
			root,
			importPath,
			theme,
			prefix,
			platform,
			tags,
			offset: offsetFromRoot(root),
			className: app ? 'App' : names(project).className,
			year: new Date().getFullYear(),
			assets: 'assets' in options && options.assets === true
		};
	}
}

export interface Project {
	app: boolean;
	angular: boolean;
	project: string;
	root: string;
	importPath: string;
	theme: string;
	prefix: string;
	platform: string;
	tags: string[];
	offset: string;
	className: string;
	year: number;
	assets: boolean;
}
