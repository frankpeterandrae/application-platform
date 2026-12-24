/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { workspaceRoot, type ProjectGraph } from '@nx/devkit';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

const { buildVersionMock } = vi.hoisted(() => ({
	buildVersionMock: vi.fn(async (app: string) => ({ app, version: '1.2.3-dev+gabc', commit: 'abc' }))
}));

vi.mock('./git-version', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./git-version')>();
	return { ...actual, buildVersion: buildVersionMock };
});

import { BuildInputs } from './build-inputs';
import { buildMetadata } from './build-metadata';
import { nextVersion, parseVersion } from './git-version';
import { packagePhp } from './package-php';
import { isAncestor } from './release-apps';
import { updateStreamdeckManifest } from './streamdeck-manifest';

describe('versioning coverage gaps', () => {
	it('validates SemVer and rejects invalid target bumps', () => {
		expect(parseVersion('9007199254740992.1.1')).toBeUndefined();
		expect(parseVersion('01.2.3')).toBeUndefined();
		expect(() => nextVersion('invalid', 'patch')).toThrow('Invalid version invalid');
	});

	it('scopes build inputs to the application dependency closure', () => {
		const graph: ProjectGraph = {
			nodes: {
				app: { name: 'app', type: 'app', data: { root: 'apps/app', tags: [], metadata: {} } },
				shared: { name: 'shared', type: 'lib', data: { root: 'libs/shared', tags: [], metadata: {} } },
				other: { name: 'other', type: 'lib', data: { root: 'libs/other', tags: [], metadata: {} } }
			},
			dependencies: {
				app: [{ source: 'app', target: 'shared', type: 'static' }],
				shared: [],
				other: []
			}
		};
		expect(() => BuildInputs.forProject(graph, 'missing', [])).toThrow('Unknown application');

		const included = BuildInputs.forProject(graph, 'app', ['!{projectRoot}/dist/**', '!{projectRoot}/**/*.test.ts']);
		expect(included('apps/app/src/main.ts')).toBe(true);
		expect(included('libs/shared/src/index.ts')).toBe(true);
		expect(included('libs/shared/src/index.test.ts')).toBe(false);
		expect(included('libs/other/src/index.ts')).toBe(false);
		expect(included('tools/versioning/release-apps.ts')).toBe(true);
		expect(included('libs/shared/src/example.stories.ts')).toBe(false);
	});

	it('loads build inputs from the current Nx graph', async () => {
		const originalCwd = process.cwd();
		const previous = process.env['NX_TASK_TARGET_PROJECT'];
		const graph: ProjectGraph = {
			nodes: { versioning: { name: 'versioning', type: 'lib', data: { root: 'tools/versioning' } } },
			dependencies: { versioning: [] }
		};
		const graphApi = {
			readCachedProjectGraph: vi.fn(() => graph),
			createProjectGraphAsync: vi.fn(async () => graph)
		};
		try {
			process.chdir(workspaceRoot);
			process.env['NX_TASK_TARGET_PROJECT'] = 'versioning';
			const cached = await BuildInputs.current('versioning', graphApi);
			expect(cached('tools/versioning/release-apps.ts')).toBe(true);
			expect(graphApi.readCachedProjectGraph).toHaveBeenCalledOnce();

			process.env['NX_TASK_TARGET_PROJECT'] = 'other';
			const included = await BuildInputs.current('versioning', graphApi);
			expect(included('tools/versioning/release-apps.ts')).toBe(true);
			expect(included('libs/example/button.stories.ts')).toBe(false);
			expect(graphApi.createProjectGraphAsync).toHaveBeenCalledOnce();
		} finally {
			process.chdir(originalCwd);
			if (previous === undefined) delete process.env['NX_TASK_TARGET_PROJECT'];
			else process.env['NX_TASK_TARGET_PROJECT'] = previous;
		}
	});

	it('updates a Stream Deck manifest and copies build metadata', () => {
		const cwd = mkdtempSync(join(tmpdir(), 'streamdeck-versioning-'));
		onTestFinished(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
		const plugin = join(cwd, 'plugin');
		const build = join(cwd, 'build');
		mkdirSync(plugin);
		mkdirSync(build);
		writeFileSync(join(plugin, 'manifest.json'), JSON.stringify({ Name: 'Test', Version: '0.0.0.0' }));
		writeFileSync(join(build, 'version.json'), JSON.stringify({ version: '1.2.3-dev+g123' }));

		updateStreamdeckManifest(plugin, build);

		expect(JSON.parse(readFileSync(join(plugin, 'manifest.json'), 'utf8')).Version).toBe('1.2.3.0');
		expect(JSON.parse(readFileSync(join(plugin, 'version.json'), 'utf8')).version).toBe('1.2.3-dev+g123');
	});

	it('rejects invalid build-metadata application names', async () => {
		const original = process.argv;
		process.argv = [original[0], original[1], 'invalid!'];
		await expect(buildMetadata()).rejects.toThrow('Expected an Nx application name');
		process.argv = original;
	});

	it('writes application metadata and platform-specific files', async () => {
		const cwd = mkdtempSync(join(tmpdir(), 'build-metadata-'));
		const originalCwd = process.cwd();
		const originalArgv = process.argv;
		onTestFinished(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
		try {
			process.chdir(cwd);
			mkdirSync(join(cwd, 'apps/homepage/src'), { recursive: true });
			writeFileSync(join(cwd, 'apps/homepage/src/index.html'), '<meta>__HOMEPAGE_VERSION__</meta>');
			for (const app of ['sample', 'homepage', 'starmap']) {
				process.argv = [originalArgv[0], originalArgv[1], app];
				buildVersionMock.mockResolvedValue({ app, version: '1.2.3-dev+gabc', commit: 'abc' });
				await buildMetadata();
				const output = join(cwd, 'tmp/versioning', app);
				expect(JSON.parse(readFileSync(join(output, 'version.json'), 'utf8'))).toEqual({
					app,
					version: '1.2.3-dev+gabc',
					commit: 'abc'
				});
				if (app === 'homepage') {
					expect(readFileSync(join(output, 'index.html'), 'utf8')).toBe('<meta>1.2.3-dev+gabc</meta>');
				}
				if (app === 'starmap') {
					expect(JSON.parse(readFileSync(join(output, 'tauri.conf.json'), 'utf8'))).toEqual({ version: '1.2.3' });
				}
			}
		} finally {
			process.argv = originalArgv;
			process.chdir(originalCwd);
		}
	});

	it('packages PHP product files and version metadata', () => {
		const cwd = mkdtempSync(join(tmpdir(), 'php-versioning-'));
		onTestFinished(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
		const source = join(cwd, 'php-api');
		const metadata = join(cwd, 'version.json');
		const output = join(cwd, 'dist');
		mkdirSync(source);
		writeFileSync(join(source, 'index.php'), '<?php echo "ok";');
		writeFileSync(join(source, 'notes.txt'), 'excluded');
		writeFileSync(metadata, JSON.stringify({ version: '1.0.0' }));

		packagePhp(source, metadata, output);

		expect(readFileSync(join(output, 'index.php'), 'utf8')).toBe('<?php echo "ok";');
		expect(readFileSync(join(output, 'version.json'), 'utf8')).toContain('1.0.0');
		expect(existsSync(join(output, 'notes.txt'))).toBe(false);
	});

	it('detects Git ancestry safely', () => {
		expect(isAncestor('HEAD', 'HEAD')).toBe(true);
	});
});
