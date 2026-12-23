import { EventEmitter } from 'node:events';

import { expect, it, vi } from 'vitest';

import { workspace } from '../test-setup';

import { watchTheme } from './watch-css';

const watcher = Object.assign(new EventEmitter(), { close: vi.fn() });
vi.mock('chokidar-watcher', () => ({ watch: () => watcher }));

it('compiles on ready, rebuilds changed SCSS and cancels pending work on shutdown', async () => {
	const { directory, put, read } = workspace();
	put('styles.scss', '$size: 2px; a { width: $size; }');
	const stop = watchTheme(directory);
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
