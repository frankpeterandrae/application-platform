import { EventEmitter } from 'node:events';

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { workspace } from '../test-setup';

import { watchTheme } from './watch-css';

const watcher = Object.assign(new EventEmitter(), { close: vi.fn() });
const compileAsyncMock = vi.hoisted(() => vi.fn());
const watchMock = vi.hoisted(() => vi.fn());
vi.mock('chokidar-watcher', () => ({ watch: watchMock }));
vi.mock('sass', async (importOriginal) => {
	const actual = await importOriginal<typeof import('sass')>();
	compileAsyncMock.mockImplementation((...args: Parameters<typeof actual.compileAsync>) => actual.compileAsync(...args));
	return { ...actual, compileAsync: compileAsyncMock };
});

beforeEach(() => {
	watcher.removeAllListeners();
	watcher.close.mockReset();
	watchMock.mockReturnValue(watcher);
});

afterEach(() => {
	process.exitCode = 0;
	vi.restoreAllMocks();
});

it('compiles on ready, rebuilds changed SCSS and cancels pending work on shutdown', async () => {
	const { directory, put, read } = workspace();
	put('styles.scss', '$size: 2px; a { width: $size; }');
	const stop = watchTheme(directory);
	const [, options] = watchMock.mock.calls[0];
	expect(options.ignored('styles.css', { isFile: () => true })).toBe(true);
	expect(options.ignored('styles.scss', { isFile: () => true })).toBe(false);
	expect(options.ignored('folder', undefined)).toBe(false);
	try {
		watcher.emit('ready');
		await vi.waitFor(() => expect(read('styles.css')).toContain('width:2px'));
		put('styles.scss', 'a { width: 3px; }');
		watcher.emit('change', 'styles.css');
		watcher.emit('change', 'styles.scss');
		await vi.waitFor(() => expect(read('styles.css')).toContain('width:3px'));
		watcher.emit('unlink', 'styles.scss');
	} finally {
		await stop();
	}
	await stop();
	expect(watcher.close).toHaveBeenCalledTimes(1);
});

it('reports Sass and watcher failures and closes the watcher', async () => {
	const failure = new Error('Sass compilation failed');
	const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
	compileAsyncMock.mockRejectedValueOnce(failure);
	const stop = watchTheme('theme');

	watcher.emit('ready');
	await vi.waitFor(() => expect(error).toHaveBeenCalledWith('CSS watcher error:', failure));
	await stop();
	expect(watcher.close).toHaveBeenCalledTimes(1);
	expect(process.exitCode).toBe(1);

	const closeError = new Error('watcher failure');
	watcher.emit('error', closeError);
	await vi.waitFor(() => expect(error).toHaveBeenCalledWith('CSS watcher error:', closeError));
});
