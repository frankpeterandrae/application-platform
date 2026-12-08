/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { PaintRepository } from '@application-platform/paint-data-access';
import { NfcEvent, type NfcStatus } from '@application-platform/paint-protocol';
import { BehaviorSubject, Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';

import { PaintNfcTagChangesService } from '../paint/paint-nfc-tag-changes.service';

import { NfcLearningService } from './nfc-learning.service';
import { NfcGateway } from './nfc.gateway';
import type { NfcService } from './nfc.service';

const UID = '0431D66DD72A81';
const READER_NAME = 'ACS ACR1552 1S CL Reader PICC 0';

const disconnectedStatus: NfcStatus = {
	state: 'disconnected',
	readerName: null,
	activeUid: null,
	lastUid: null,
	error: null
};

const connectedStatus: NfcStatus = {
	state: 'connected',
	readerName: READER_NAME,
	activeUid: null,
	lastUid: null,
	error: null
};

const activeTagStatus: NfcStatus = {
	...connectedStatus,
	activeUid: UID,
	lastUid: UID
};

describe('NfcGateway', () => {
	let gateway: NfcGateway;
	let status: BehaviorSubject<NfcStatus>;
	let tagDetected: Subject<string>;
	let changesService: PaintNfcTagChangesService;
	let learningService: NfcLearningService;

	const PAINT_ID = 'citadel:21-03';

	const openClient = {
		readyState: WebSocket.OPEN,
		send: vi.fn()
	};

	const closedClient = {
		readyState: WebSocket.CLOSED,
		send: vi.fn()
	};

	beforeEach(() => {
		vi.resetAllMocks();

		status = new BehaviorSubject<NfcStatus>(disconnectedStatus);

		tagDetected = new Subject<string>();

		changesService = new PaintNfcTagChangesService();

		const nfcService = {
			status$: status.asObservable(),
			tagDetected$: tagDetected.asObservable(),
			getStatus: vi.fn(() => status.value)
		} as unknown as NfcService;

		learningService = new NfcLearningService({
			findById: vi.fn(() => ({ id: PAINT_ID }))
		} as unknown as PaintRepository);

		gateway = new NfcGateway(nfcService, changesService, learningService);

		Object.assign(gateway, {
			server: {
				clients: new Set([openClient, closedClient])
			}
		});

		gateway.afterInit();
	});

	afterEach(() => {
		gateway.onModuleDestroy();
		changesService.onModuleDestroy();
		learningService.onModuleDestroy();

		status.complete();
		tagDetected.complete();
	});

	describe('handleConnection', () => {
		it('should send the current reader and learning status to a newly connected client', () => {
			gateway.handleConnection(openClient as unknown as WebSocket);

			expect(openClient.send).toHaveBeenCalledTimes(2);
			expect(openClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: NfcEvent.StatusChanged,
					data: disconnectedStatus
				})
			);
			expect(openClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: NfcEvent.LearningChanged,
					data: { active: false }
				})
			);
		});

		it('should send the latest reader status', () => {
			status.next(activeTagStatus);
			openClient.send.mockClear();

			gateway.handleConnection(openClient as unknown as WebSocket);

			expect(openClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: NfcEvent.StatusChanged,
					data: activeTagStatus
				})
			);
		});

		it('should not send messages to a closed client', () => {
			gateway.handleConnection(closedClient as unknown as WebSocket);

			expect(closedClient.send).not.toHaveBeenCalled();
		});
	});

	describe('handleGetStatus', () => {
		it('should send the current status to the requesting client', () => {
			gateway.handleGetStatus(openClient as unknown as WebSocket);

			expect(openClient.send).toHaveBeenCalledExactlyOnceWith(
				JSON.stringify({
					event: NfcEvent.StatusChanged,
					data: disconnectedStatus
				})
			);
		});

		it('should not broadcast the requested status to other clients', () => {
			const anotherClient = {
				readyState: WebSocket.OPEN,
				send: vi.fn()
			};

			Object.assign(gateway, {
				server: {
					clients: new Set([openClient, anotherClient])
				}
			});

			gateway.handleGetStatus(openClient as unknown as WebSocket);

			expect(openClient.send).toHaveBeenCalledOnce();

			expect(anotherClient.send).not.toHaveBeenCalled();
		});
	});

	describe('status$', () => {
		it('should not broadcast the initial BehaviorSubject value', () => {
			expect(openClient.send).not.toHaveBeenCalled();
		});

		it('should broadcast reader status changes', () => {
			status.next(connectedStatus);

			expect(openClient.send).toHaveBeenCalledExactlyOnceWith(
				JSON.stringify({
					event: NfcEvent.StatusChanged,
					data: connectedStatus
				})
			);
		});

		it('should broadcast tag presence changes', () => {
			status.next(activeTagStatus);

			expect(openClient.send).toHaveBeenCalledExactlyOnceWith(
				JSON.stringify({
					event: NfcEvent.StatusChanged,
					data: activeTagStatus
				})
			);
		});

		it('should broadcast reader errors', () => {
			const errorStatus: NfcStatus = {
				...connectedStatus,
				state: 'error',
				error: 'Read failed'
			};

			status.next(errorStatus);

			expect(openClient.send).toHaveBeenCalledExactlyOnceWith(
				JSON.stringify({
					event: NfcEvent.StatusChanged,
					data: errorStatus
				})
			);
		});

		it('should not broadcast to closed clients', () => {
			status.next(connectedStatus);

			expect(closedClient.send).not.toHaveBeenCalled();
		});
	});

	describe('tagDetected$', () => {
		it('should broadcast detected NFC tags', () => {
			tagDetected.next(UID);

			expect(openClient.send).toHaveBeenCalledExactlyOnceWith(
				JSON.stringify({
					event: NfcEvent.TagDetected,
					data: { uid: UID }
				})
			);
		});

		it('should broadcast every detection event', () => {
			tagDetected.next(UID);
			tagDetected.next(UID);

			expect(openClient.send).toHaveBeenCalledTimes(2);
		});

		it('should not broadcast detected tags to closed clients', () => {
			tagDetected.next(UID);

			expect(closedClient.send).not.toHaveBeenCalled();
		});
	});

	describe('changed$', () => {
		it('should broadcast NFC association changes', () => {
			changesService.notifyChanged();

			expect(openClient.send).toHaveBeenCalledExactlyOnceWith(
				JSON.stringify({
					event: NfcEvent.TagsChanged,
					data: null
				})
			);
		});

		it('should not broadcast association changes to closed clients', () => {
			changesService.notifyChanged();

			expect(closedClient.send).not.toHaveBeenCalled();
		});
	});

	describe('broadcast', () => {
		it('should continue broadcasting when one client throws', () => {
			const failingClient = {
				readyState: WebSocket.OPEN,
				send: vi.fn(() => {
					throw new Error('Send failed');
				})
			};

			Object.assign(gateway, {
				server: {
					clients: new Set([failingClient, openClient])
				}
			});

			tagDetected.next(UID);

			expect(failingClient.send).toHaveBeenCalledOnce();

			expect(openClient.send).toHaveBeenCalledOnce();
		});
	});

	describe('lifecycle', () => {
		it('should not create duplicate subscriptions', () => {
			gateway.afterInit();
			gateway.afterInit();

			status.next(connectedStatus);
			tagDetected.next(UID);
			changesService.notifyChanged();

			expect(openClient.send).toHaveBeenCalledTimes(3);
		});

		it('should unsubscribe from all events on destruction', () => {
			gateway.onModuleDestroy();

			status.next(connectedStatus);
			tagDetected.next(UID);
			changesService.notifyChanged();

			expect(openClient.send).not.toHaveBeenCalled();
		});
	});

	describe('learning mode', () => {
		const anotherClient = {
			readyState: WebSocket.OPEN,
			send: vi.fn()
		};

		beforeEach(() => {
			anotherClient.send.mockClear();

			Object.assign(gateway, {
				server: {
					clients: new Set([openClient, anotherClient])
				}
			});
		});

		it('should start learning for the requesting client', () => {
			gateway.handleStartLearning(openClient as unknown as WebSocket, { paintId: PAINT_ID });

			expect(learningService.active).toBe(true);

			expect(openClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: NfcEvent.LearningChanged,
					data: {
						active: true,
						owned: true,
						paintId: PAINT_ID,
						revision: 1
					}
				})
			);
		});

		it('should report the session as occupied to other clients', () => {
			gateway.handleStartLearning(openClient as unknown as WebSocket, { paintId: PAINT_ID });

			expect(anotherClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: NfcEvent.LearningChanged,
					data: {
						active: true,
						owned: false,
						paintId: PAINT_ID,
						revision: 1
					}
				})
			);
		});

		it('should reject competing learning requests', () => {
			gateway.handleStartLearning(openClient as unknown as WebSocket, { paintId: PAINT_ID });

			gateway.handleStartLearning(anotherClient as unknown as WebSocket, { paintId: PAINT_ID });

			expect(anotherClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: NfcEvent.LearningError,
					data: {
						code: 'busy'
					}
				})
			);
		});

		it('should send learning detections only to the owner', () => {
			gateway.handleStartLearning(openClient as unknown as WebSocket, { paintId: PAINT_ID });

			openClient.send.mockClear();
			anotherClient.send.mockClear();

			tagDetected.next(UID);

			const message = JSON.stringify({
				event: NfcEvent.LearningTagDetected,
				data: {
					uid: UID,
					paintId: PAINT_ID,
					revision: 1
				}
			});

			expect(openClient.send).toHaveBeenCalledWith(message);

			expect(anotherClient.send).not.toHaveBeenCalledWith(message);
		});

		it('should not send learning detections in normal mode', () => {
			tagDetected.next(UID);

			expect(openClient.send).toHaveBeenCalledExactlyOnceWith(
				JSON.stringify({
					event: NfcEvent.TagDetected,
					data: { uid: UID }
				})
			);
		});

		it('should stop learning on request by the owner', () => {
			const client = openClient as unknown as WebSocket;

			gateway.handleStartLearning(client, { paintId: PAINT_ID });

			gateway.handleStopLearning(client);

			expect(learningService.active).toBe(false);
		});

		it('should stop learning when its owner disconnects', () => {
			const client = openClient as unknown as WebSocket;

			gateway.handleStartLearning(client, { paintId: PAINT_ID });

			gateway.handleDisconnect(client);

			expect(learningService.active).toBe(false);
		});

		it('should preserve learning when another client disconnects', () => {
			gateway.handleStartLearning(openClient as unknown as WebSocket, { paintId: PAINT_ID });

			gateway.handleDisconnect(anotherClient as unknown as WebSocket);

			expect(learningService.active).toBe(true);
		});

		it('should reject malformed learning requests', () => {
			gateway.handleStartLearning(openClient as unknown as WebSocket, null);

			expect(openClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: NfcEvent.LearningError,
					data: {
						code: 'invalid-paint-id'
					}
				})
			);

			expect(learningService.active).toBe(false);
		});
	});
});
