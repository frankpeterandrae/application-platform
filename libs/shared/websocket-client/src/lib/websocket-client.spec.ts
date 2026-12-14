/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { afterEach, expect, it, vi } from 'vitest';
import { WebSocket, WebSocketServer } from 'ws';

import { type Socket, WebSocketClient } from './websocket-client';

class TestSocket extends EventTarget {
	public readyState = 0;
	public send = vi.fn();
	public close = vi.fn(() => this.dispatchEvent(new CloseEvent('close', { code: 1006 })));
}
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

it('sends only while open and closes a failing socket without replaying commands', () => {
	vi.useFakeTimers();
	const first = new TestSocket();
	const next = new TestSocket();
	const retry = vi.fn(() => true);
	const client = new WebSocketClient('ws://test', {
		create: vi.fn().mockReturnValueOnce(first).mockReturnValue(next),
		state: vi.fn(),
		message: vi.fn(),
		retry
	});

	expect(client.send('offline')).toBe(false);
	client.start();
	expect(client.send('pending')).toBe(false);
	first.readyState = 1;
	first.dispatchEvent(new Event('open'));
	expect(client.send('online')).toBe(true);
	expect(first.send).toHaveBeenCalledExactlyOnceWith('online');

	first.send.mockImplementationOnce(() => {
		throw new Error('Connection lost');
	});
	expect(client.send('failed')).toBe(false);
	expect(first.close).toHaveBeenCalledOnce();
	expect(retry).toHaveBeenCalledWith(1006, true);
	vi.advanceTimersByTime(1201);
	next.readyState = 1;
	next.dispatchEvent(new Event('open'));
	expect(next.send).not.toHaveBeenCalled();
	expect(client.send('new')).toBe(true);
	expect(next.send).toHaveBeenCalledExactlyOnceWith('new');
	client.stop();
});

it('allows a manual restart after a failed handshake and respects an orderly shutdown', () => {
	vi.useFakeTimers();
	const socket = new TestSocket();
	const create = vi
		.fn()
		.mockImplementationOnce(() => {
			throw new Error('Cannot create socket');
		})
		.mockReturnValue(socket);
	const state = vi.fn();
	const retry = vi.fn(() => false);
	const client = new WebSocketClient('ws://test', { create, state, retry, message: vi.fn() });

	client.start();
	expect(retry).toHaveBeenCalledWith(1006, false);
	expect(state).toHaveBeenLastCalledWith('disconnected');
	expect(vi.getTimerCount()).toBe(0);

	client.start();
	socket.dispatchEvent(new Event('open'));
	socket.dispatchEvent(new CloseEvent('close', { code: 1001 }));
	expect(retry).toHaveBeenLastCalledWith(1001, true);
	expect(state).toHaveBeenLastCalledWith('disconnected');
	expect(vi.getTimerCount()).toBe(0);
});

it('ignores callbacks already queued before stop, even after a new connection opens', () => {
	vi.useFakeTimers();
	const old = new TestSocket();
	const listeners = vi.spyOn(old, 'addEventListener');
	const current = new TestSocket();
	const state = vi.fn();
	const message = vi.fn();
	const client = new WebSocketClient('ws://test', {
		create: vi.fn().mockReturnValueOnce(old).mockReturnValue(current),
		state,
		message,
		retry: vi.fn()
	});
	client.start();
	client.stop();
	client.start();
	current.dispatchEvent(new Event('open'));
	state.mockClear();

	for (const [type, callback] of listeners.mock.calls) {
		if (typeof callback === 'function') callback(new MessageEvent(type, { data: 'late' }));
	}
	expect(old.close).toHaveBeenCalledOnce();
	expect(current.close).not.toHaveBeenCalled();
	expect(state).not.toHaveBeenCalled();
	expect(message).not.toHaveBeenCalled();
	current.dispatchEvent(new MessageEvent('message', { data: 'current' }));
	expect(message).toHaveBeenCalledExactlyOnceWith('current');
	client.stop();
});

it('limits backoff, ignores old sockets and releases retry and idle timers', () => {
	vi.useFakeTimers();
	vi.spyOn(Math, 'random').mockReturnValue(0.5);
	const sockets: TestSocket[] = [];
	const message = vi.fn();
	const client = new WebSocketClient('ws://test', {
		create: () => {
			const socket = new TestSocket();
			sockets.push(socket);
			return socket as unknown as Socket;
		},
		state: vi.fn(),
		message,
		retry: () => true,
		idleTimeout: 45000
	});
	client.start();
	client.start();
	expect(sockets).toHaveLength(1);
	for (const delay of [1000, 2000, 4000, 8000, 16000, 30000, 30000]) {
		const count = sockets.length;
		sockets[count - 1].close();
		vi.advanceTimersByTime(delay - 1);
		expect(sockets).toHaveLength(count);
		vi.advanceTimersByTime(1);
		expect(sockets).toHaveLength(count + 1);
	}
	const current = sockets[sockets.length - 1];
	current.dispatchEvent(new Event('open'));
	sockets[0].dispatchEvent(new MessageEvent('message', { data: 'late' }));
	expect(message).not.toHaveBeenCalled();
	vi.advanceTimersByTime(45000);
	expect(current.close).toHaveBeenCalledOnce();
	client.stop();
	expect(vi.getTimerCount()).toBe(0);
});

it('reconnects two clients independently after a server restart', async () => {
	let server = new WebSocketServer({ host: '127.0.0.1', port: 0 });
	await new Promise<void>((resolve) => server.once('listening', resolve));
	const { port } = server.address() as { port: number };
	const received = [vi.fn(), vi.fn()];
	const clients = received.map(
		(message) =>
			new WebSocketClient('ws://127.0.0.1:' + port, {
				create: (url): WebSocket => new WebSocket(url),
				retry: (): boolean => true,
				state: vi.fn(),
				message
			})
	);
	try {
		clients.forEach((client) => client.start());
		await vi.waitFor(() => expect(server.clients.size).toBe(2));
		for (const socket of server.clients) socket.terminate();
		await new Promise<void>((resolve) => server.close(() => resolve()));
		server = new WebSocketServer({ host: '127.0.0.1', port });
		await vi.waitFor(() => expect(server.clients.size).toBe(2), { timeout: 3000 });
		for (const socket of server.clients) socket.send('updated');
		await vi.waitFor(() => received.forEach((callback) => expect(callback).toHaveBeenCalledExactlyOnceWith('updated')));
	} finally {
		clients.forEach((client) => client.stop());
		await new Promise<void>((resolve) => server.close(() => resolve()));
	}
});
