/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';

// Keep Angular Devkit's Chokidar 5 peer separate from this watcher.
import { watch } from 'chokidar-watcher';
import { compileAsync } from 'sass';

import { isMain } from '../is-main';

export function watchTheme(themePath: string) {
	const cssOutputPath = path.join(themePath, 'styles.css');
	let timer: NodeJS.Timeout | undefined;
	let compilation: Promise<void> | undefined;
	let pending = false;
	let stopping = false;
	let shutdown: Promise<void> | undefined;

	const watcher = watch(themePath, {
		persistent: true,
		ignoreInitial: true,
		ignored: (filePath, stats) => stats?.isFile() === true && !filePath.endsWith('.scss')
	});

	async function compileSass() {
		const result = await compileAsync(path.join(themePath, 'styles.scss'), { style: 'compressed' });
		const css = result.css.replaceAll(/\/\*!.*?Frank-Peter Andrä.*?\*\//gs, '');
		await fs.writeFile(cssOutputPath, css);
		console.log(`CSS successfully compiled to ${cssOutputPath}`);
	}

	function stop() {
		if (!shutdown) {
			stopping = true;
			clearTimeout(timer);
			shutdown = Promise.all([watcher.close(), compilation]).then(() => {
				console.log('CSS watcher stopped.');
			});
		}
		return shutdown;
	}

	function fail(error: unknown) {
		console.error('CSS watcher error:', error);
		process.exitCode = 1;
		void stop().catch((closeError) => console.error('CSS watcher shutdown error:', closeError));
	}

	function rebuild() {
		if (stopping || compilation) return;
		compilation = (async () => {
			do {
				pending = false;
				await compileSass();
			} while (pending && !stopping);
		})();
		void compilation.then(
			() => {
				compilation = undefined;
			},
			(error) => {
				compilation = undefined;
				fail(error);
			}
		);
	}

	for (const event of ['add', 'change', 'unlink'] as const) {
		watcher.on(event, (filePath) => {
			if (stopping || !filePath.endsWith('.scss')) return;
			console.log(`SCSS ${event}: ${filePath}`);
			pending = true;
			clearTimeout(timer);
			timer = setTimeout(rebuild, 100);
		});
	}

	// Compile after the initial scan so edits during compilation cannot be missed.
	watcher.on('ready', rebuild).on('error', fail);
	return stop;
}

if (isMain(import.meta.url)) {
	const stop = watchTheme(path.join(import.meta.dirname, '../../../libs/shared/ui-theme/src/lib/theme'));
	for (const signal of ['SIGINT', 'SIGTERM']) {
		process.on(
			signal,
			() =>
				void stop().catch((error: unknown) => {
					console.error(error);
					process.exitCode = 1;
				})
		);
	}
}
