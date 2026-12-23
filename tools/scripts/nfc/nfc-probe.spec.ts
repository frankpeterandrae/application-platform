import { EventEmitter } from 'node:events';

import { expect, it, vi } from 'vitest';

import { probe } from './nfc-probe';

it('deduplicates normalized UIDs per reader until the matching card is removed', ({ onTestFinished }) => {
	const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
	onTestFinished(() => {
		vi.restoreAllMocks();
	});
	const nfc = new EventEmitter();
	probe(nfc);
	const reader = (name: string) => {
		const device = Object.assign(new EventEmitter(), { reader: { name } });
		nfc.emit('reader', device);
		return device;
	};
	const first = reader('one');
	const second = reader('two');
	const card = { uid: 'a0:FF', type: 'tag' };
	first.emit('card', card);
	first.emit('card.off', { uid: 'bb' });
	first.emit('card', { ...card, uid: 'A0 FF' });
	second.emit('card', card);
	first.emit('card.off', { uid: 'a0ff' });
	first.emit('card', card);
	first.emit('card', { type: 'tag' });
	first.emit('end');
	expect(warn).toHaveBeenCalledWith('Card UID is undefined.', 'tag');
	expect(log.mock.calls.filter(([line]) => line === 'Card detected: A0FF (tag)')).toHaveLength(3);
	expect(log).toHaveBeenCalledWith('Reader one disconnected.');
});
