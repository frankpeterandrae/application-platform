/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint, PaintNfcTag } from '@application-platform/shared-paint';
import type { PaintNfcTagRepository, PaintRepository } from '@application-platform/stream-suite-paint-data-access';
import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { PaintSelectionService } from '../paint/paint-selection.service';

import type { NfcLearningService } from './nfc-learning.service';
import { NfcPaintSelectionService } from './nfc-paint-selection.service';
import type { NfcService } from './nfc.service';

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

const tag: PaintNfcTag = {
	uid: UID,
	paintId: paint.id
};

describe('NfcPaintSelectionService', () => {
	let service: NfcPaintSelectionService;
	let tagDetected: Subject<string>;

	const paintNfcTagRepository = {
		findByUid: vi.fn()
	};

	const paintRepository = {
		findById: vi.fn()
	};

	const paintSelectionService = {
		select: vi.fn()
	};

	const nfcLearningService = {
		active: false
	};

	beforeEach(() => {
		vi.resetAllMocks();

		tagDetected = new Subject<string>();

		paintNfcTagRepository.findByUid.mockReturnValue(tag);
		paintRepository.findById.mockReturnValue(paint);

		const nfcService = {
			tagDetected$: tagDetected.asObservable()
		} as unknown as NfcService;

		nfcLearningService.active = false;

		service = new NfcPaintSelectionService(
			nfcService,
			paintNfcTagRepository as unknown as PaintNfcTagRepository,
			paintRepository as unknown as PaintRepository,
			paintSelectionService as unknown as PaintSelectionService,
			nfcLearningService as unknown as NfcLearningService
		);

		service.onModuleInit();
	});

	afterEach(() => {
		service.onModuleDestroy();
		tagDetected.complete();
	});

	it('should resolve a detected NFC tag', () => {
		tagDetected.next(UID);

		expect(paintNfcTagRepository.findByUid).toHaveBeenCalledExactlyOnceWith(UID);
	});

	it('should load the associated paint', () => {
		tagDetected.next(UID);

		expect(paintRepository.findById).toHaveBeenCalledExactlyOnceWith(paint.id);
	});

	it('should select the associated paint', () => {
		tagDetected.next(UID);

		expect(paintSelectionService.select).toHaveBeenCalledExactlyOnceWith(paint);
	});

	it('should ignore unknown NFC tags', () => {
		paintNfcTagRepository.findByUid.mockReturnValue(undefined);

		tagDetected.next(UNKNOWN_UID);

		expect(paintRepository.findById).not.toHaveBeenCalled();

		expect(paintSelectionService.select).not.toHaveBeenCalled();
	});

	it('should ignore associations without an existing paint', () => {
		paintRepository.findById.mockReturnValue(undefined);

		tagDetected.next(UID);

		expect(paintSelectionService.select).not.toHaveBeenCalled();
	});

	it('should allow selecting the same paint again', () => {
		tagDetected.next(UID);
		tagDetected.next(UID);

		expect(paintSelectionService.select).toHaveBeenCalledTimes(2);
	});

	it('should handle NFC repository errors', () => {
		paintNfcTagRepository.findByUid.mockImplementationOnce(() => {
			throw new Error('Database error');
		});

		tagDetected.next(UID);

		expect(paintRepository.findById).not.toHaveBeenCalled();

		expect(paintSelectionService.select).not.toHaveBeenCalled();
	});

	it('should handle paint repository errors', () => {
		paintRepository.findById.mockImplementationOnce(() => {
			throw new Error('Database error');
		});

		tagDetected.next(UID);

		expect(paintSelectionService.select).not.toHaveBeenCalled();
	});

	it('should recover after a repository error', () => {
		paintNfcTagRepository.findByUid.mockImplementationOnce(() => {
			throw new Error('Database error');
		});

		tagDetected.next(UID);
		tagDetected.next(UID);

		expect(paintSelectionService.select).toHaveBeenCalledExactlyOnceWith(paint);
	});

	it('should recover after a selection error', () => {
		paintSelectionService.select.mockImplementationOnce(() => {
			throw new Error('Selection failed');
		});

		tagDetected.next(UID);
		tagDetected.next(UID);

		expect(paintSelectionService.select).toHaveBeenCalledTimes(2);
	});

	it('should resolve the association on every detection', () => {
		tagDetected.next(UID);

		const updatedTag: PaintNfcTag = {
			uid: UID,
			paintId: 'citadel:21-04'
		};

		paintNfcTagRepository.findByUid.mockReturnValue(updatedTag);

		const updatedPaint: Paint = {
			...paint,
			id: updatedTag.paintId,
			sku: '21-04',
			name: 'Updated Paint'
		};

		paintRepository.findById.mockReturnValue(updatedPaint);

		tagDetected.next(UID);

		expect(paintSelectionService.select).toHaveBeenNthCalledWith(1, paint);

		expect(paintSelectionService.select).toHaveBeenNthCalledWith(2, updatedPaint);
	});

	it('should not create duplicate subscriptions', () => {
		service.onModuleInit();
		service.onModuleInit();

		tagDetected.next(UID);

		expect(paintSelectionService.select).toHaveBeenCalledOnce();
	});

	it('should unsubscribe on destruction', () => {
		service.onModuleDestroy();

		tagDetected.next(UID);

		expect(paintSelectionService.select).not.toHaveBeenCalled();
	});

	it('should suppress automatic paint selection during learning', () => {
		nfcLearningService.active = true;

		tagDetected.next(UID);

		expect(paintNfcTagRepository.findByUid).not.toHaveBeenCalled();

		expect(paintSelectionService.select).not.toHaveBeenCalled();
	});

	it('should resume normal paint selection when learning stops', () => {
		nfcLearningService.active = true;

		tagDetected.next(UID);

		expect(paintSelectionService.select).not.toHaveBeenCalled();

		nfcLearningService.active = false;

		tagDetected.next(UID);

		expect(paintSelectionService.select).toHaveBeenCalledExactlyOnceWith(paint);
	});
});
