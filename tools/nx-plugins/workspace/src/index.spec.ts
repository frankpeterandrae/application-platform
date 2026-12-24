/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { addProjectConfiguration, readJson, type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { angularApplication, angularLibrary, typescriptLibrary } from './index.ts';
import { WorkspaceProject } from './project.ts';

describe('Workspace generators', () => {
	let tree: Tree;
	const library = { name: 'locomotive', scope: 'z21-suite', type: 'feature', prefix: 'z21' };
	const app = { name: 'control-ui', scope: 'z21-suite', prefix: 'z21', port: 4280 };
	const themes = 'libs/shared/ui-theme/src/lib/theme/themes';

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
		tree.delete('.oxfmtrc.json');
		writeJson(tree, 'nx.json', { useInferencePlugins: false, targetDefaults: { build: { cache: true } } });
	});

	it('creates a platform-independent TypeScript library with the scoped public API', async () => {
		await typescriptLibrary(tree, { scope: 'stream-suite', name: 'messages', type: 'protocol', platform: 'agnostic' });
		const root = 'libs/stream-suite/messages';
		const config = readJson(tree, root + '/project.json');
		expect(config.name).toBe('stream-suite-messages');
		expect(config.tags).toEqual(['type:protocol', 'scope:stream-suite', 'platform:agnostic']);
		expect(config.targets.typecheck.dependsOn).toEqual(['typecheck-lib', 'typecheck-test']);
		expect(config.targets.stylelint).toBeUndefined();
		expect(readJson(tree, root + '/tsconfig.lib.json').compilerOptions.types).toEqual([]);
		expect(readJson(tree, 'tsconfig.base.json').compilerOptions.paths['@application-platform/stream-suite-messages'][0]).toMatch(
			/libs\/stream-suite\/messages\/src\/index.ts$/
		);
		expect(tree.read(root + '/src/lib/stream-suite-messages.ts', 'utf8')).toContain('export class StreamSuiteMessages');
	});

	it('adds Angular library assets only on request', async () => {
		await angularLibrary(tree, { ...library, assets: true });
		const root = 'libs/z21-suite/locomotive';
		const config = readJson(tree, root + '/project.json');
		expect(config.name).toBe('z21-suite-locomotive');
		expect(config.metadata.assets).toEqual([
			{ input: '{projectRoot}/src/assets', output: 'assets/z21-suite-locomotive', glob: '**/*' }
		]);
		expect(tree.exists(root + '/src/assets/.gitkeep')).toBe(true);
		expect(tree.read(root + '/src/lib/z21-suite-locomotive/z21-suite-locomotive.ts', 'utf8')).toContain("selector: 'z21-locomotive'");
		expect(config.targets.stylelint.executor).toBe('nx-stylelint:lint');
	});

	it('supports a second library with the same short name in a different scope', async () => {
		await angularLibrary(tree, library);
		await angularLibrary(tree, { ...library, scope: 'shared', prefix: 'fpa' });
		expect(readJson(tree, 'libs/shared/locomotive/project.json').metadata).toBeUndefined();
		expect(Object.keys(readJson(tree, 'tsconfig.base.json').compilerOptions.paths)).toEqual(
			expect.arrayContaining(['@application-platform/z21-suite-locomotive', '@application-platform/shared-locomotive'])
		);
	});

	it('preserves Nx defaults and connects a new theme, assets and version metadata', async () => {
		const defaults = readJson(tree, 'nx.json');
		await angularApplication(tree, app);
		const config = readJson(tree, 'apps/control-ui/project.json');
		expect(readJson(tree, 'nx.json')).toEqual(defaults);
		expect(config.implicitDependencies).toContain('shared-ui-theme');
		expect(config.targets.build.executor).toBe('@application-platform/assets-nx-plugin:application');
		expect(config.targets.build.options.assets).toBeUndefined();
		expect(config.targets.build.options.styles).toContain(themes + '/control-ui-theme.scss');
		expect(config.targets.serve.executor).toBe('@application-platform/assets-nx-plugin:dev-server');
		expect(config.targets.serve.options.port).toBe(4280);
		expect(config.targets['version-metadata'].options.command).toContain('build-metadata.ts control-ui');
		expect(config.metadata.assets).toContainEqual({
			glob: 'version.json',
			input: 'tmp/versioning/control-ui',
			output: '/',
			consumers: ['application']
		});
		expect(tree.read(themes + '/control-ui-theme.scss', 'utf8')).toContain('palettes/control-ui');
		expect(tree.read(themes + '/palettes/_control-ui.scss', 'utf8')).toContain('theme-tokens.theme');
	});

	it.each(['apps/control-ui/src/main.ts', themes + '/control-ui-theme.scss', themes + '/palettes/_control-ui.scss'])(
		'protects existing files at %s',
		async (path) => {
			tree.write(path, 'original');
			const before = tree.listChanges();
			await expect(angularApplication(tree, app)).rejects.toThrow('already exists');
			expect(tree.listChanges()).toEqual(before);
		}
	);

	it('rejects duplicate project names in other folders', async () => {
		addProjectConfiguration(tree, 'z21-suite-locomotive', { root: 'libs/existing' });
		await expect(angularLibrary(tree, library)).rejects.toThrow('already exists');
	});

	it('preserves existing import aliases', async () => {
		writeJson(tree, 'tsconfig.base.json', {
			compilerOptions: { paths: { '@application-platform/z21-suite-locomotive': ['existing.ts'] } }
		});
		await expect(angularLibrary(tree, library)).rejects.toThrow('already exists');
	});

	it('rejects paths outside the requested scope', async () => {
		await expect(angularLibrary(tree, { ...library, name: '../outside' })).rejects.toThrow('kebab-case');
	});

	it('rejects an occupied serve port', async () => {
		addProjectConfiguration(tree, 'existing', { root: 'apps/existing', targets: { serve: { options: { port: 4280 } } } });
		await expect(angularApplication(tree, app)).rejects.toThrow('Port 4280');
	});

	it('rejects overlapping project roots and out-of-range ports', async () => {
		await expect(angularApplication(tree, { ...app, port: 65536 })).rejects.toThrow('Expected an integer port between 1 and 65535.');

		addProjectConfiguration(tree, 'parent', { root: 'apps' });
		await expect(angularApplication(tree, app)).rejects.toThrow('Project root overlaps with parent');
	});

	it('returns the resolved project identity with optional Angular assets disabled', () => {
		const project = WorkspaceProject.resolve(tree, { scope: 'stream-suite', name: 'messages', type: 'protocol', platform: 'node' });
		expect(project).toMatchObject({
			app: false,
			angular: false,
			project: 'stream-suite-messages',
			platform: 'node',
			assets: false
		});
	});
});
