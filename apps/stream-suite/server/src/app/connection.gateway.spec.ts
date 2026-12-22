/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { expect, it, vi } from 'vitest';
import { WebSocket, type WebSocketServer } from 'ws';

import { ConnectionGateway } from './connection.gateway';

it('terminates half-open clients, keeps responsive ones and signals shutdown', () => {
	vi.useFakeTimers();
	try {
		const active = { readyState: WebSocket.OPEN, once: vi.fn(), ping: vi.fn(), send: vi.fn(), terminate: vi.fn(), close: vi.fn() };
		const stale = { ...active, once: vi.fn(), terminate: vi.fn() };
		const gateway = new ConnectionGateway();
		gateway.afterInit({ clients: new Set([active, stale]) } as unknown as WebSocketServer);
		vi.advanceTimersByTime(15000);
		active.once.mock.calls[0][1]();
		vi.advanceTimersByTime(15000);
		expect(stale.terminate).toHaveBeenCalledOnce();
		expect(active.terminate).not.toHaveBeenCalled();
		gateway.beforeApplicationShutdown();
		expect(active.close).toHaveBeenCalledWith(1001, 'Server shutdown');
		expect(vi.getTimerCount()).toBe(0);
	} finally {
		vi.useRealTimers();
	}
});
