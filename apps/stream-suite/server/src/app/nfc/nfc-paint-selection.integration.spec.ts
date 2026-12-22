/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint } from '@application-platform/shared-paint';
import type {
	PaintNfcTagRepository,
	PaintRecentSelectionRepository,
	PaintRepository
} from '@application-platform/stream-suite-paint-data-access';
import { PaintEvent } from '@application-platform/stream-suite-paint-protocol';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';

import { PaintSelectionService } from '../paint/paint-selection.service';
import { PaintStateService } from '../paint/paint-state.service';
import { PaintGateway } from '../paint/paint.gateway';

import { NfcLearningService } from './nfc-learning.service';
import { NfcPaintSelectionService } from './nfc-paint-selection.service';
import type { NfcReader } from './nfc-reader';
import type { NfcConfig } from './nfc.config';
import type { NfcReaderEvent } from './nfc.model';
import { NfcService } from './nfc.service';

const READER_NAME = 'ACS ACR1552 1S CL Reader PICC 0';
const UID = '0431D66DD72A81';
const UNKNOWN_UID = '0431D66DD72A82';

const paint: Paint = {
	id: 'citadel:21-03',
	brand: 'citadel',
	sku: '21-03',
	name: 'Mephiston Red',
	mainColor: '#991115',
	colorGroups: ['red']
};

const manualPaint: Paint = {
	id: 'citadel:21-04',
	brand: 'citadel',
	sku: '21-04',
	name: 'Manual Paint',
	mainColor: '#123456',
	colorGroups: []
};

class MockNfcReader implements NfcReader {
	public readonly events = new Subject<NfcReaderEvent>();

	public readonly events$ = this.events.asObservable();

	public readonly start = vi.fn();
	public readonly stop = vi.fn();
}

describe('NFC paint selection integration', () => {
	let reader: MockNfcReader;
	let nfcService: NfcService;
	let selectionService: PaintSelectionService;
	let learningService: NfcLearningService;
	let nfcPaintSelectionService: NfcPaintSelectionService;
	let gateway: PaintGateway;

	const client = {
		readyState: WebSocket.OPEN,
		send: vi.fn()
	};

	const recentPaintRepository = {
		select: vi.fn()
	};

	const paintNfcTagRepository = {
		findByUid: vi.fn()
	};

	const paintRepository = {
		findById: vi.fn()
	};

	function connect(): void {
		reader.events.next({
			type: 'connected',
			readerName: READER_NAME
		});
	}

	function disconnect(): void {
		reader.events.next({
			type: 'disconnected',
			readerName: READER_NAME
		});
	}

	function scan(uid = UID): void {
		reader.events.next({
			type: 'card',
			readerName: READER_NAME,
			uid
		});
	}

	function remove(): void {
		reader.events.next({
			type: 'card.removed',
			readerName: READER_NAME
		});
	}

	beforeEach(() => {
		vi.resetAllMocks();

		reader = new MockNfcReader();

		const config: NfcConfig = {
			enabled: true,
			readerName: 'PICC'
		};

		nfcService = new NfcService(config, reader);

		paintNfcTagRepository.findByUid.mockImplementation((uid: string) => (uid === UID ? { uid, paintId: paint.id } : undefined));

		paintRepository.findById.mockReturnValue(paint);

		selectionService = new PaintSelectionService(
			new PaintStateService(),
			recentPaintRepository as unknown as PaintRecentSelectionRepository
		);

		learningService = new NfcLearningService(paintRepository as unknown as PaintRepository);
		nfcPaintSelectionService = new NfcPaintSelectionService(
			nfcService,
			paintNfcTagRepository as unknown as PaintNfcTagRepository,
			paintRepository as unknown as PaintRepository,
			selectionService,
			learningService
		);

		gateway = new PaintGateway(selectionService);

		Object.assign(gateway, {
			server: {
				clients: new Set([client])
			}
		});

		gateway.afterInit();

		nfcPaintSelectionService.onModuleInit();
		nfcService.onApplicationBootstrap();

		connect();
	});

	afterEach(() => {
		nfcPaintSelectionService.onModuleDestroy();
		learningService.onModuleDestroy();
		nfcService.onModuleDestroy();
		gateway.onModuleDestroy();
		selectionService.onModuleDestroy();

		reader.events.complete();
	});

	it('should broadcast a paint selected via NFC', () => {
		scan();

		expect(selectionService.getCurrentPaint()).toEqual(paint);

		expect(recentPaintRepository.select).toHaveBeenCalledExactlyOnceWith(paint.id);

		expect(client.send).toHaveBeenCalledExactlyOnceWith(
			JSON.stringify({
				event: PaintEvent.Changed,
				data: paint
			})
		);
	});

	it('should ignore repeated detections of an active tag', () => {
		scan();
		scan();
		scan();

		expect(recentPaintRepository.select).toHaveBeenCalledOnce();

		expect(client.send).toHaveBeenCalledOnce();
	});

	it('should preserve the paint when the tag is removed', () => {
		scan();
		remove();

		expect(selectionService.getCurrentPaint()).toEqual(paint);

		expect(client.send).toHaveBeenCalledOnce();
	});

	it('should allow selecting the same tag after removal', () => {
		scan();
		remove();
		scan();

		expect(recentPaintRepository.select).toHaveBeenCalledTimes(2);

		expect(client.send).toHaveBeenCalledTimes(2);
	});

	it('should preserve the current paint for an unknown tag', () => {
		scan();
		remove();
		scan(UNKNOWN_UID);

		expect(selectionService.getCurrentPaint()).toEqual(paint);

		expect(client.send).toHaveBeenCalledOnce();
	});

	it('should preserve the selected paint when the reader disconnects', () => {
		scan();
		disconnect();

		expect(selectionService.getCurrentPaint()).toEqual(paint);

		expect(client.send).toHaveBeenCalledOnce();
	});

	it('should allow selections after reconnecting the reader', () => {
		scan();
		disconnect();
		connect();
		scan();

		expect(client.send).toHaveBeenCalledTimes(2);
	});

	it('should allow manual selections after NFC selections', () => {
		scan();

		gateway.handlePaintSelect(manualPaint);

		expect(selectionService.getCurrentPaint()).toEqual(manualPaint);

		expect(client.send).toHaveBeenLastCalledWith(
			JSON.stringify({
				event: PaintEvent.Changed,
				data: manualPaint
			})
		);
	});

	it('should allow NFC selections after manual selections', () => {
		gateway.handlePaintSelect(manualPaint);

		scan();

		expect(selectionService.getCurrentPaint()).toEqual(paint);
	});

	it('should not override a manual selection while a tag remains active', () => {
		scan();

		gateway.handlePaintSelect(manualPaint);

		scan();

		expect(selectionService.getCurrentPaint()).toEqual(manualPaint);

		expect(client.send).toHaveBeenCalledTimes(2);
	});

	it('should preserve the current paint when NFC lookup fails', () => {
		gateway.handlePaintSelect(manualPaint);

		paintNfcTagRepository.findByUid.mockImplementationOnce(() => {
			throw new Error('Database error');
		});

		scan();

		expect(selectionService.getCurrentPaint()).toEqual(manualPaint);

		expect(client.send).toHaveBeenCalledOnce();
	});

	it('should allow clearing an NFC selection via WebSocket', () => {
		scan();

		gateway.handleClearPaint();

		expect(selectionService.getCurrentPaint()).toBeUndefined();

		expect(client.send).toHaveBeenLastCalledWith(
			JSON.stringify({
				event: PaintEvent.Changed
			})
		);
	});
});
