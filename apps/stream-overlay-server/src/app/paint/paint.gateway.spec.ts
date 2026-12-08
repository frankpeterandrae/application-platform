/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint } from '@application-platform/paint';
import { PaintEvent } from '@application-platform/paint-protocol';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';

import type { PaintSelectionService } from './paint-selection.service';
import { PaintGateway } from './paint.gateway';

const paint: Paint = {
	id: 'citadel:21-03',
	brand: 'citadel',
	sku: '21-03',
	name: 'Mephiston Red',
	mainColor: '#991115',
	colorGroups: ['red']
};

describe('PaintGateway', () => {
	let gateway: PaintGateway;
	let paintChanged: Subject<Paint | undefined>;

	const paintSelectionService = {
		getCurrentPaint: vi.fn(),
		select: vi.fn(),
		clear: vi.fn()
	};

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

		paintChanged = new Subject<Paint | undefined>();

		gateway = new PaintGateway({
			...paintSelectionService,
			paintChanged$: paintChanged.asObservable()
		} as unknown as PaintSelectionService);

		Object.assign(gateway, {
			server: {
				clients: new Set([openClient, closedClient])
			}
		});

		gateway.afterInit();
	});

	afterEach(() => {
		gateway.onModuleDestroy();
		paintChanged.complete();
	});

	describe('handleConnection', () => {
		it('should send current paint to a newly connected client', () => {
			paintSelectionService.getCurrentPaint.mockReturnValue(paint);

			const client = {
				send: vi.fn()
			} as unknown as WebSocket;

			gateway.handleConnection(client);

			expect(client.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: PaintEvent.Changed,
					data: paint
				})
			);
		});

		it('should not send anything when no paint is selected', () => {
			const client = {
				send: vi.fn()
			} as unknown as WebSocket;

			gateway.handleConnection(client);

			expect(client.send).not.toHaveBeenCalled();
		});
	});

	describe('handleGetCurrent', () => {
		it('should send the current paint to the requesting client', () => {
			paintSelectionService.getCurrentPaint.mockReturnValue(paint);

			const client = {
				send: vi.fn()
			} as unknown as WebSocket;

			gateway.handleGetCurrent(client);

			expect(client.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: PaintEvent.Changed,
					data: paint
				})
			);
		});

		it('should not send anything when no paint is selected', () => {
			const client = {
				send: vi.fn()
			} as unknown as WebSocket;

			gateway.handleGetCurrent(client);

			expect(client.send).not.toHaveBeenCalled();
		});
	});

	describe('handlePaintSelect', () => {
		it('should delegate paint selection to the service', () => {
			gateway.handlePaintSelect(paint);

			expect(paintSelectionService.select).toHaveBeenCalledExactlyOnceWith(paint);
		});

		it('should not broadcast independently of the selection service', () => {
			gateway.handlePaintSelect(paint);

			expect(openClient.send).not.toHaveBeenCalled();
		});
	});

	describe('handleClearPaint', () => {
		it('should delegate clearing to the selection service', () => {
			gateway.handleClearPaint();

			expect(paintSelectionService.clear).toHaveBeenCalledOnce();
		});

		it('should not broadcast independently of the selection service', () => {
			gateway.handleClearPaint();

			expect(openClient.send).not.toHaveBeenCalled();
		});
	});

	describe('paintChanged$', () => {
		it('should broadcast paint changes to open clients', () => {
			paintChanged.next(paint);

			expect(openClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: PaintEvent.Changed,
					data: paint
				})
			);
		});

		it('should not broadcast to closed clients', () => {
			paintChanged.next(paint);

			expect(closedClient.send).not.toHaveBeenCalled();
		});

		it('should broadcast a cleared selection', () => {
			paintChanged.next(undefined);

			expect(openClient.send).toHaveBeenCalledWith(
				JSON.stringify({
					event: PaintEvent.Changed
				})
			);
		});

		it('should broadcast each selection event once', () => {
			paintChanged.next(paint);
			paintChanged.next(paint);

			expect(openClient.send).toHaveBeenCalledTimes(2);
		});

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

			paintChanged.next(paint);

			expect(failingClient.send).toHaveBeenCalledOnce();

			expect(openClient.send).toHaveBeenCalledOnce();
		});
	});

	describe('lifecycle', () => {
		it('should not create duplicate subscriptions', () => {
			gateway.afterInit();
			gateway.afterInit();

			paintChanged.next(paint);

			expect(openClient.send).toHaveBeenCalledOnce();
		});

		it('should unsubscribe on destruction', () => {
			gateway.onModuleDestroy();

			paintChanged.next(paint);

			expect(openClient.send).not.toHaveBeenCalled();
		});
	});
});
