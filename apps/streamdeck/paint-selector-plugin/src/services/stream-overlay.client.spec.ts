/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { PaintEvent } from '@application-platform/stream-suite-paint-protocol';

import { StreamOverlayClient } from './stream-overlay.client';

const mocks = vi.hoisted(() => ({ sockets: [] as Array<EventTarget & { readyState: number; send: ReturnType<typeof vi.fn> }> }));
vi.mock('ws', () => ({
	WebSocket: class extends EventTarget {
		public once = vi.fn();
		public readyState = 0;
		public send = vi.fn();
		public close = vi.fn();
		constructor() {
			super();
			mocks.sockets.push(this);
		}
	}
}));
describe('StreamOverlayClient', () => {
	const fetchMock = vi.fn();

	beforeEach(() => {
		mocks.sockets.length = 0;

		vi.stubGlobal('fetch', fetchMock);

		fetchMock.mockReset();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it.each([
		['getBrands', '/api/paint-brands'],
		['getPaints', '/api/paints'],
		['getRecentPaints', '/api/recent']
	] as const)('should load data using %s', async (method, path) => {
		const data = [{ id: 'test' }];

		fetchMock.mockResolvedValue({
			ok: true,
			json: vi.fn().mockResolvedValue(data)
		});

		const client = new StreamOverlayClient(vi.fn(), vi.fn());

		const result = await client[method]();

		expect(fetchMock).toHaveBeenCalledWith(`http://localhost:3000${path}`, expect.objectContaining({ signal: expect.anything() }));
		expect(result).toEqual(data);
	});

	it('should throw when a request fails', async () => {
		fetchMock.mockResolvedValue({
			ok: false,
			status: 500,
			statusText: 'Internal Server Error'
		});

		const client = new StreamOverlayClient(vi.fn(), vi.fn());

		await expect(client.getBrands()).rejects.toThrow('Request failed: 500 Internal Server Error');
	});

	it('never queues commands and reconnects only after an established session', () => {
		vi.useFakeTimers();
		const changed = vi.fn();
		const client = new StreamOverlayClient(vi.fn(), changed);
		client.clearPaint();
		expect(mocks.sockets).toHaveLength(0);
		client.start();
		mocks.sockets[0].dispatchEvent(new Event('close'));
		vi.advanceTimersByTime(30000);
		expect(mocks.sockets).toHaveLength(1);
		client.start();
		const socket = mocks.sockets[1];
		client.clearPaint();
		client.selectPaint({ id: 'red' } as never);
		socket.readyState = 1;
		socket.dispatchEvent(new Event('open'));
		expect(socket.send).not.toHaveBeenCalled();
		client.clearPaint();
		expect(socket.send).toHaveBeenCalledWith(JSON.stringify({ event: PaintEvent.Clear }));
		socket.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ event: PaintEvent.Changed }) }));
		expect(changed).toHaveBeenCalledOnce();
		socket.dispatchEvent(new Event('close'));
		vi.advanceTimersByTime(1201);
		expect(mocks.sockets).toHaveLength(3);
		mocks.sockets[2].dispatchEvent(Object.assign(new Event('close'), { code: 1001 }));
		vi.advanceTimersByTime(60000);
		expect(mocks.sockets).toHaveLength(3);
		client.stop();
		vi.useRealTimers();
	});
});
