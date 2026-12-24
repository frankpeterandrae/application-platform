/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const gitExecutable = process.platform === 'win32' ? String.raw`C:\Program Files\Git\cmd\git.exe` : '/usr/bin/git';
const projects = ['shared-telemetry', 'z21-suite-locomotive', 'control-ui'];

/** Exercises the installed Nx CLI against a disposable copy of the workspace conventions. */
class GeneratorIntegrationTest {
	private readonly root = this.createFixtureRoot();
	private readonly env = {
		...process.env,
		NX_WORKSPACE_ROOT_PATH: this.root,
		NX_DAEMON: 'false',
		NX_NO_CLOUD: 'true',
		NX_TUI: 'false',
		NX_INTERACTIVE: 'false',
		NX_CACHE_DIRECTORY: join(this.root, '.nx/cache'),
		NX_WORKSPACE_DATA_DIRECTORY: join(this.root, '.nx/workspace-data')
	};

	/** Isolates generated projects and their Git metadata in a disposable workspace. */
	public run(): void {
		try {
			this.prepare();
			this.generate();
			this.verify();
		} finally {
			rmSync(this.root, { recursive: true, force: true, maxRetries: 5 });
		}
	}

	private prepare(): void {
		for (const path of [
			'.gitignore',
			'.prettierrc',
			'.prettierignore',
			'.stylelintrc.json',
			'eslint.config.mjs',
			'global.d.ts',
			'nx.json',
			'package.json',
			'package-lock.json',
			'tsconfig.base.json',
			'tsconfig.tools.json',
			'vitest.project.ts',
			'vitest.setup.ts',
			'tools/nx-plugins/workspace',
			'tools/nx-plugins/assets',
			'tools/nx-plugins/storybook',
			'tools/versioning',
			'libs/shared/testing',
			'libs/shared/ui-theme'
		]) {
			cpSync(path, join(this.root, path), { recursive: true });
		}
		symlinkSync(resolve('node_modules'), join(this.root, 'node_modules'), 'junction');

		// Version metadata reads HEAD. Never inherit a Git hook's index or working tree.
		for (const key of Object.keys(this.env)) {
			if (key.startsWith('GIT_') || key.startsWith('NX_TASK_')) Reflect.deleteProperty(this.env, key);
		}
		const git = (args: string[]): void => {
			execFileSync(gitExecutable, args, { cwd: this.root, env: this.env, stdio: 'inherit' });
		};
		git(['init', '--quiet']);
		git([
			'-c',
			'user.name=Nx',
			'-c',
			'user.email=nx@example.invalid',
			'-c',
			'core.hooksPath=.git/no-hooks',
			'commit',
			'--quiet',
			'--no-gpg-sign',
			'--allow-empty',
			'-m',
			'test: initialize fixture'
		]);
	}

	private nx(args: string[], capture = false): string {
		const nx = JSON.parse(readFileSync('node_modules/nx/package.json', 'utf8'));
		const cli = resolve('node_modules/nx', nx.bin.nx);
		return execFileSync(process.execPath, [cli, ...args], {
			cwd: this.root,
			env: this.env,
			encoding: 'utf8',
			stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit'
		});
	}

	private generate(): void {
		this.nx([
			'g',
			'@application-platform/workspace-nx-plugin:typescript-library',
			'telemetry',
			'--scope=shared',
			'--type=domain',
			'--platform=agnostic'
		]);
		this.nx([
			'g',
			'@application-platform/workspace-nx-plugin:angular-library',
			'locomotive',
			'--scope=z21-suite',
			'--type=feature',
			'--prefix=z21',
			'--assets'
		]);
		this.nx([
			'g',
			'@application-platform/workspace-nx-plugin:angular-application',
			'control-ui',
			'--scope=z21-suite',
			'--prefix=z21',
			'--port=4280'
		]);
	}

	private verify(): void {
		// run-many silently skips missing targets, for example when Vitest inference breaks.
		for (const project of projects) {
			const { targets } = JSON.parse(this.nx(['show', 'project', project, '--json'], true));
			for (const target of ['lint', 'typecheck', 'test']) {
				assert.ok(targets[target]?.executor, `Missing target ${project}:${target}`);
			}
		}

		this.nx(['run-many', '-p', ...projects, '-t', 'lint', 'typecheck', '--skip-nx-cache', '--output-style=static']);
		this.nx(['run-many', '-p', ...projects, '-t', 'test', '--passWithNoTests=false', '--skip-nx-cache', '--output-style=static']);

		const routes = join(this.root, 'apps/control-ui/src/app/app.routes.ts');
		const original = readFileSync(routes, 'utf8');
		const emptyRoutes = /export\s+const\s+appRoutes\s*:\s*Routes\s*=\s*\[\s*\]/;
		assert.match(original, emptyRoutes);
		writeFileSync(
			routes,
			"import { Z21SuiteLocomotive } from '@application-platform/z21-suite-locomotive';\n" +
				original.replace(emptyRoutes, "export const appRoutes: Routes = [{ path: '', component: Z21SuiteLocomotive }]")
		);
		const probe = 'generator integration test';
		writeFileSync(join(this.root, 'libs/z21-suite/locomotive/src/assets/probe.txt'), probe);
		this.nx(['build', 'control-ui', '--configuration=production', '--skip-nx-cache', '--output-style=static']);
		const browser = join(this.root, 'dist/apps/control-ui/browser');
		assert.equal(readFileSync(join(browser, 'assets/z21-suite-locomotive/probe.txt'), 'utf8'), probe);
		assert.equal(JSON.parse(readFileSync(join(browser, 'version.json'), 'utf8')).app, 'control-ui');
	}

	private createFixtureRoot(): string {
		// Nx normalizes template paths without drive letters, so keep the fixture on the workspace drive.
		const directory = resolve('tmp');
		mkdirSync(directory, { recursive: true });
		return mkdtempSync(join(directory, 'nx-generators-'));
	}
}

new GeneratorIntegrationTest().run();
