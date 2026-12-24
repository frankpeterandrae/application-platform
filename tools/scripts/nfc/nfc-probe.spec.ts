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

it('clears active cards on empty removals and reports reader and device errors', ({ onTestFinished }) => {
	const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
	const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
	onTestFinished(() => {
		vi.restoreAllMocks();
	});
	const nfc = new EventEmitter();
	probe(nfc);
	const reader = Object.assign(new EventEmitter(), { reader: { name: 'test-reader' } });
	nfc.emit('reader', reader);
	reader.emit('card', { uid: 'c0:ffee', type: 'tag' });
	reader.emit('card.off', { type: 'tag' });
	reader.emit('card', { uid: 'c0ffee', type: 'tag' });
	reader.emit('error', new Error('reader disconnected'));
	reader.emit('end');
	nfc.emit('error', new Error('device unavailable'));

	expect(log.mock.calls.filter(([message]) => message === 'Card detected: C0FFEE (tag)')).toHaveLength(2);
	expect(error).toHaveBeenCalledWith('Error occurred on reader test-reader:', expect.any(Error));
	expect(error).toHaveBeenCalledWith('NFC error:', expect.any(Error));
});
