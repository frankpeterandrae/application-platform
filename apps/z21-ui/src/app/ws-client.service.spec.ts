/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TestBed } from '@angular/core/testing';
import {
	MessageValidator,
	PROTOCOL_VERSION,
	Z21CommandName,
	Z21ServerMessageName,
	type ClientToServer,
	type CvNack,
	type CvRead,
	type CvResult,
	type CvWrite,
	type ServerToClient,
	type SessionReady
} from '@application-platform/protocol';
import { Logger } from '@application-platform/shared-ui';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';

import { setupTestingModule } from '../test-setup';

import { WsClientService } from './ws-client.service';
import { Z21UiStore } from './z21-ui-store.service';

class MockWebSocket {
	public static readonly OPEN = 1;
	public static readonly CLOSED = 3;

	public readyState = MockWebSocket.OPEN;

	public onopen: ((event: Event) => void) | null = null;
	public onclose: ((event: CloseEvent) => void) | null = null;
	public onmessage: ((event: MessageEvent) => void) | null = null;

	public readonly send = vi.fn<(data: string) => void>();
	public readonly close = vi.fn();

	constructor(public readonly url: string) {}
}

describe('WsClientService type safety', () => {
	type Request = WsClientService['request'];
	type MessageBuilder = Parameters<Request>[0];

	it('accepts only CV read and write commands', () => {
		expectTypeOf<MessageBuilder>().toEqualTypeOf<(requestId: string) => CvRead | CvWrite>();
	});

	it('returns a promise resolving to a CV result', () => {
		expectTypeOf<ReturnType<Request>>().toEqualTypeOf<Promise<CvResult>>();
	});

	it('does not allow a session-ready response for CV requests', () => {
		expectTypeOf<ReturnType<Request>>().not.toEqualTypeOf<Promise<SessionReady>>();
	});

	it('allows all client commands through send', () => {
		expectTypeOf<WsClientService['send']>().toEqualTypeOf<(message: ClientToServer) => boolean>();
	});
});

describe('WsClientService', () => {
	let originalWebSocket: typeof WebSocket;
	let socket: MockWebSocket;

	const trackPowerCommand = {
		type: Z21CommandName.TRACK_POWER_SET,
		payload: {
			powerOn: true,
			requestId: 'req-1'
		}
	} satisfies ClientToServer;

	const trackPowerMessage = {
		type: Z21ServerMessageName.TRACK_POWER,
		payload: {
			powerOn: true,
			shortCircuit: false,
			emergencyStop: false,
			programmingMode: false
		}
	} satisfies ServerToClient;

	const warn = vi.fn<Logger['warn']>();

	function receiveRawMessage(data: string): void {
		socket.onmessage?.(new MessageEvent('message', { data }));
	}

	function receiveMessage(message: ServerToClient): void {
		receiveRawMessage(JSON.stringify(message));
	}

	function getSentCvRead(index = 0): CvRead {
		const message: unknown = JSON.parse(socket.send.mock.calls[index][0]);

		if (!MessageValidator.isClientToServerMessage(message) || message.type !== Z21CommandName.CV_READ) {
			throw new Error(`Expected a CV read command at index ${index}`);
		}

		return message;
	}

	beforeEach(async () => {
		originalWebSocket = globalThis.WebSocket;

		warn.mockReset();

		const captureSocket = (instance: MockWebSocket): void => {
			socket = instance;
		};

		class TestWebSocket extends MockWebSocket {
			constructor(url: string | URL) {
				super(String(url));
				captureSocket(this);
			}
		}

		globalThis.WebSocket = TestWebSocket as unknown as typeof WebSocket;

		await setupTestingModule({
			providers: [
				WsClientService,
				{
					provide: Logger,
					useValue: { warn }
				}
			]
		});
	});

	afterEach(() => {
		globalThis.WebSocket = originalWebSocket;
		vi.useRealTimers();
		vi.restoreAllMocks();
	});

	it('connects to the application WebSocket endpoint', () => {
		TestBed.inject(WsClientService);

		expect(socket.url).toContain('/ws');
	});

	it('marks the connection as connected and sends the session hello on open', () => {
		const service = TestBed.inject(WsClientService);

		socket.onopen?.(new Event('open'));

		expect(service.status()).toBe('connected');

		const sent = JSON.parse(socket.send.mock.calls[0][0]) as ClientToServer;

		expect(sent).toEqual(
			expect.objectContaining({
				type: Z21CommandName.SESSION_HELLO,
				payload: expect.objectContaining({
					protocolVersion: PROTOCOL_VERSION,
					clientName: 'ui'
				})
			})
		);
	});

	it('serializes and sends protocol messages when the socket is open', () => {
		const service = TestBed.inject(WsClientService);

		expect(service.send(trackPowerCommand)).toBe(true);

		expect(socket.send).toHaveBeenCalledWith(JSON.stringify(trackPowerCommand));
	});

	it('does not send protocol messages when the socket is closed', () => {
		const service = TestBed.inject(WsClientService);

		socket.readyState = MockWebSocket.CLOSED;

		expect(service.send(trackPowerCommand)).toBe(false);
		expect(socket.send).not.toHaveBeenCalled();
	});

	it('forwards valid incoming messages to registered handlers', () => {
		const service = TestBed.inject(WsClientService);
		const handler = vi.fn();

		service.onMessage(handler);

		receiveMessage(trackPowerMessage);

		expect(handler).toHaveBeenCalledWith(trackPowerMessage);
	});

	it('updates lastMessage for valid incoming messages', () => {
		const service = TestBed.inject(WsClientService);

		receiveMessage(trackPowerMessage);

		expect(JSON.parse(service.lastMessage())).toEqual([trackPowerMessage]);
	});

	it('rejects malformed JSON and logs a warning', () => {
		const service = TestBed.inject(WsClientService);
		const handler = vi.fn();

		service.onMessage(handler);

		receiveRawMessage('{not-json');

		expect(handler).not.toHaveBeenCalled();
		expect(service.lastMessage()).toBe('[]');

		expect(warn).toHaveBeenCalledOnce();
		expect(warn).toHaveBeenCalledWith('ws.message.rejected', {
			reason: 'invalid json'
		});
	});

	it('rejects unknown message types and logs a warning', () => {
		const service = TestBed.inject(WsClientService);
		const handler = vi.fn();

		service.onMessage(handler);

		receiveRawMessage(
			JSON.stringify({
				type: 'unknown.message',
				payload: {}
			})
		);

		expect(handler).not.toHaveBeenCalled();
		expect(service.lastMessage()).toBe('[]');

		expect(warn).toHaveBeenCalledOnce();
		expect(warn).toHaveBeenCalledWith('ws.message.rejected', {
			reason: 'invalid server message'
		});
	});

	it('rejects invalid payloads without logging their contents', () => {
		const service = TestBed.inject(WsClientService);
		const handler = vi.fn();

		service.onMessage(handler);

		receiveRawMessage(
			JSON.stringify({
				type: Z21ServerMessageName.TRACK_POWER,
				payload: {
					powerOn: 'invalid',
					sensitiveData: 'must-not-be-logged'
				}
			})
		);

		expect(handler).not.toHaveBeenCalled();
		expect(service.lastMessage()).toBe('[]');

		expect(warn).toHaveBeenCalledOnce();
		expect(warn).toHaveBeenCalledWith('ws.message.rejected', {
			reason: 'invalid server message'
		});

		expect(JSON.stringify(warn.mock.calls)).not.toContain('must-not-be-logged');
	});

	it('unregisters message handlers', () => {
		const service = TestBed.inject(WsClientService);
		const handler = vi.fn();

		const unregister = service.onMessage(handler);

		unregister();

		receiveMessage(trackPowerMessage);

		expect(handler).not.toHaveBeenCalled();
	});

	it('resolves parallel requests in reverse response order', async () => {
		const service = TestBed.inject(WsClientService);

		const firstRequest = service.request(createCvRead);
		const secondRequest = service.request(createCvRead);

		expect(socket.send).toHaveBeenCalledTimes(2);

		const firstCommand = getSentCvRead();
		const secondCommand = getSentCvRead(1);

		expect(firstCommand.payload.requestId).not.toBe(secondCommand.payload.requestId);

		const firstResponse: CvResult = {
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: firstCommand.payload.requestId,
				cvAddress: 29,
				cvValue: 7
			}
		};

		const secondResponse: CvResult = {
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: secondCommand.payload.requestId,
				cvAddress: 29,
				cvValue: 12
			}
		};

		const firstSettled = vi.fn();

		void firstRequest.then(firstSettled, firstSettled);

		receiveMessage(secondResponse);

		await expect(secondRequest).resolves.toEqual(secondResponse);

		expect(firstSettled).not.toHaveBeenCalled();

		receiveMessage(firstResponse);

		await expect(firstRequest).resolves.toEqual(firstResponse);
	});

	it.each([
		{
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: 'unknown-request',
				cvAddress: 29,
				cvValue: 12
			}
		},
		{
			type: Z21ServerMessageName.CV_NACK,
			payload: {
				requestId: 'unknown-request',
				error: 'Unexpected CV error'
			}
		}
	] satisfies (CvResult | CvNack)[])('keeps pending requests open when receiving $type with an unknown request ID', async (message) => {
		const service = TestBed.inject(WsClientService);
		const handler = vi.fn();

		service.onMessage(handler);

		const promise = service.request(createCvRead);
		const command = getSentCvRead();
		const settled = vi.fn();

		void promise.then(settled, settled);

		receiveMessage(message);

		await Promise.resolve();

		expect(handler).toHaveBeenCalledWith(message);
		expect(settled).not.toHaveBeenCalled();

		const response: CvResult = {
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: command.payload.requestId,
				cvAddress: 29,
				cvValue: 7
			}
		};

		receiveMessage(response);

		await expect(promise).resolves.toEqual(response);
	});

	it('keeps a CV request open when an unrelated message has the same request ID', async () => {
		const service = TestBed.inject(WsClientService);
		const promise = service.request(createCvRead);

		const command = getSentCvRead();
		const settled = vi.fn();

		void promise.then(settled, settled);

		const sessionReady: SessionReady = {
			type: Z21ServerMessageName.SESSION_READY,
			payload: {
				requestId: command.payload.requestId,
				protocolVersion: PROTOCOL_VERSION
			}
		};

		receiveMessage(sessionReady);

		await Promise.resolve();

		expect(settled).not.toHaveBeenCalled();

		const response: CvResult = {
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: command.payload.requestId,
				cvAddress: 29,
				cvValue: 7
			}
		};

		receiveMessage(response);

		await expect(promise).resolves.toEqual(response);
	});

	it('rejects only the matching parallel request when receiving a CV nack', async () => {
		const service = TestBed.inject(WsClientService);

		const firstRequest = service.request(createCvRead);
		const secondRequest = service.request(createCvRead);

		expect(socket.send).toHaveBeenCalledTimes(2);

		const firstCommand = JSON.parse(socket.send.mock.calls[0][0]) as CvRead;
		const secondCommand = JSON.parse(socket.send.mock.calls[1][0]) as CvRead;

		const response: CvResult = {
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: firstCommand.payload.requestId,
				cvAddress: 29,
				cvValue: 7
			}
		};

		const nack: CvNack = {
			type: Z21ServerMessageName.CV_NACK,
			payload: {
				requestId: secondCommand.payload.requestId,
				error: 'CV read failed'
			}
		};

		const firstSettled = vi.fn();

		void firstRequest.then(firstSettled, firstSettled);

		const rejection = expect(secondRequest).rejects.toThrow('CV read failed');

		receiveMessage(nack);

		await rejection;

		expect(firstSettled).not.toHaveBeenCalled();

		receiveMessage(response);

		await expect(firstRequest).resolves.toEqual(response);
	});

	it('preserves the last valid state and continues processing after an invalid payload', () => {
		const service = TestBed.inject(WsClientService);
		const store = TestBed.inject(Z21UiStore);

		service.onMessage((message) => store.updateFromServer(message));

		receiveMessage(trackPowerMessage);

		expect(store.powerOn()).toBe(true);
		expect(warn).not.toHaveBeenCalled();

		const lastValidMessage = service.lastMessage();

		receiveRawMessage(
			JSON.stringify({
				type: Z21ServerMessageName.TRACK_POWER,
				payload: {
					powerOn: false
				}
			})
		);

		expect(store.powerOn()).toBe(true);
		expect(service.lastMessage()).toBe(lastValidMessage);
		expect(warn).toHaveBeenCalledOnce();

		const powerOffMessage = {
			...trackPowerMessage,
			payload: {
				...trackPowerMessage.payload,
				powerOn: false
			}
		} satisfies ServerToClient;

		receiveMessage(powerOffMessage);

		expect(store.powerOn()).toBe(false);

		expect(JSON.parse(service.lastMessage())).toEqual([trackPowerMessage, powerOffMessage]);

		expect(warn).toHaveBeenCalledOnce();
	});

	describe('request cleanup', () => {
		let service: WsClientService;
		let initialTimerCount: number;

		beforeEach(() => {
			vi.useFakeTimers();

			service = TestBed.inject(WsClientService);
			initialTimerCount = vi.getTimerCount();
		});

		afterEach(() => {
			expect(vi.getTimerCount()).toBe(initialTimerCount);
			expect(service['pending'].size).toBe(0);
		});

		it('rejects the request when the message builder throws', async () => {
			const error = new Error('Failed to build message');

			const promise = service.request(() => {
				throw error;
			});

			await expect(promise).rejects.toBe(error);

			expect(socket.send).not.toHaveBeenCalled();
		});

		it('rejects the request when sending throws', async () => {
			const error = new Error('Failed to send message');

			socket.send.mockImplementationOnce(() => {
				throw error;
			});

			const promise = service.request(createCvRead);

			await expect(promise).rejects.toBe(error);

			expect(socket.send).toHaveBeenCalledOnce();
		});

		it('keeps existing requests pending when sending another request fails', async () => {
			const firstRequest = service.request(createCvRead);
			const firstCommand = getSentCvRead();

			const error = new Error('Failed to send second request');

			socket.send.mockImplementationOnce(() => {
				throw error;
			});

			const secondRequest = service.request(createCvRead);

			await expect(secondRequest).rejects.toBe(error);

			expect(vi.getTimerCount()).toBe(initialTimerCount + 1);
			expect(service['pending'].size).toBe(1);

			const response: CvResult = {
				type: Z21ServerMessageName.CV_RESULT,
				payload: {
					requestId: firstCommand.payload.requestId,
					cvAddress: 29,
					cvValue: 7
				}
			};

			receiveMessage(response);

			await expect(firstRequest).resolves.toEqual(response);
		});

		it('rejects a request immediately when the socket is not connected', async () => {
			socket.readyState = MockWebSocket.CLOSED;

			const promise = service.request(createCvRead);

			await expect(promise).rejects.toThrow('WebSocket is not connected');

			expect(socket.send).not.toHaveBeenCalled();
		});

		it('rejects all pending requests when the connection closes', async () => {
			const firstRequest = service.request(createCvRead);
			const secondRequest = service.request(createCvRead);

			expect(vi.getTimerCount()).toBe(initialTimerCount + 2);

			const firstRejection = expect(firstRequest).rejects.toThrow('WebSocket connection closed');
			const secondRejection = expect(secondRequest).rejects.toThrow('WebSocket connection closed');

			socket.onclose?.(new CloseEvent('close'));

			await Promise.all([firstRejection, secondRejection]);

			expect(service.status()).toBe('disconnected');
		});

		it('rejects a request after its timeout', async () => {
			const promise = service.request(createCvRead, {
				timeoutMs: 10
			});

			const expectation = expect(promise).rejects.toThrow('Request timed out');

			await vi.advanceTimersByTimeAsync(10);

			await expectation;
		});

		it('resolves a request when a matching CV result is received', async () => {
			const promise = service.request(createCvRead);
			const sent = getSentCvRead();

			const response: CvResult = {
				type: Z21ServerMessageName.CV_RESULT,
				payload: {
					requestId: sent.payload.requestId,
					cvAddress: 29,
					cvValue: 7
				}
			};

			receiveMessage(response);

			await expect(promise).resolves.toEqual(response);
		});

		it('rejects a request when a matching CV nack is received', async () => {
			const promise = service.request(createCvRead);
			const sent = getSentCvRead();

			const response: CvNack = {
				type: Z21ServerMessageName.CV_NACK,
				payload: {
					requestId: sent.payload.requestId,
					error: 'boom'
				}
			};

			receiveMessage(response);

			await expect(promise).rejects.toThrow('boom');
		});
	});
});

function createCvRead(requestId: string): CvRead {
	return {
		type: Z21CommandName.CV_READ,
		payload: {
			requestId,
			cvAddress: 29
		}
	};
}
