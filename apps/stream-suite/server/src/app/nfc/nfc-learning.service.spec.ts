/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { PaintId } from '@application-platform/shared-paint';
import type { PaintRepository } from '@application-platform/stream-suite-paint-data-access';
import { NfcLearningErrorCode } from '@application-platform/stream-suite-paint-protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WebSocket } from 'ws';

import { NfcLearningService } from './nfc-learning.service';

const FIRST_PAINT_ID: PaintId = 'citadel:21-03';
const SECOND_PAINT_ID: PaintId = 'citadel:21-04';
const UID = '0431D66DD72A81';

describe('NfcLearningService', () => {
	let service: NfcLearningService;

	const firstClient = {} as WebSocket;
	const secondClient = {} as WebSocket;

	const paintRepository = {
		findById: vi.fn()
	};

	beforeEach(() => {
		vi.resetAllMocks();

		paintRepository.findById.mockImplementation((id: PaintId) => ({ id }));

		service = new NfcLearningService(paintRepository as unknown as PaintRepository);
	});

	afterEach(() => {
		service.onModuleDestroy();
	});

	it('should start in normal operation', () => {
		expect(service.active).toBe(false);
		expect(service.owner).toBeUndefined();

		expect(service.getState(firstClient)).toEqual({
			active: false
		});
	});

	it('should activate learning for an existing paint', () => {
		expect(service.start(firstClient, FIRST_PAINT_ID)).toBeUndefined();

		expect(service.active).toBe(true);
		expect(service.owner).toBe(firstClient);

		expect(service.getState(firstClient)).toEqual({
			active: true,
			owned: true,
			paintId: FIRST_PAINT_ID,
			revision: 1
		});
	});

	it('should expose ownership from the clients perspective', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		expect(service.getState(secondClient)).toEqual({
			active: true,
			owned: false,
			paintId: FIRST_PAINT_ID,
			revision: 1
		});
	});

	it('should reject invalid paint IDs', () => {
		expect(service.start(firstClient, 'invalid')).toBe(NfcLearningErrorCode.INVALID_PAINT_ID);

		expect(service.active).toBe(false);
	});

	it('should reject unknown paints', () => {
		paintRepository.findById.mockReturnValue(undefined);

		expect(service.start(firstClient, FIRST_PAINT_ID)).toBe(NfcLearningErrorCode.PAINT_NOT_FOUND);

		expect(service.active).toBe(false);
	});

	it('should handle repository errors', () => {
		paintRepository.findById.mockImplementation(() => {
			throw new Error('Database error');
		});

		expect(service.start(firstClient, FIRST_PAINT_ID)).toBe(NfcLearningErrorCode.INTERNAL_ERROR);

		expect(service.active).toBe(false);
	});

	it('should allow the owner to change the target paint', () => {
		service.start(firstClient, FIRST_PAINT_ID);
		service.start(firstClient, SECOND_PAINT_ID);

		expect(service.getState(firstClient)).toEqual({
			active: true,
			owned: true,
			paintId: SECOND_PAINT_ID,
			revision: 2
		});
	});

	it('should preserve the revision when the target does not change', () => {
		service.start(firstClient, FIRST_PAINT_ID);
		service.start(firstClient, FIRST_PAINT_ID);

		expect(service.getState(firstClient)).toEqual({
			active: true,
			owned: true,
			paintId: FIRST_PAINT_ID,
			revision: 1
		});
	});

	it('should reject activation by another client', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		expect(service.start(secondClient, SECOND_PAINT_ID)).toBe(NfcLearningErrorCode.BUSY);

		expect(service.owner).toBe(firstClient);
	});

	it('should allow the owner to stop learning', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		expect(service.stop(firstClient)).toBeUndefined();

		expect(service.active).toBe(false);
	});

	it('should reject stop requests from other clients', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		expect(service.stop(secondClient)).toBe(NfcLearningErrorCode.NOT_OWNER);

		expect(service.active).toBe(true);
	});

	it('should stop learning when the owner disconnects', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		service.release(firstClient);

		expect(service.active).toBe(false);
		expect(service.owner).toBeUndefined();
	});

	it('should ignore disconnections from unrelated clients', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		service.release(secondClient);

		expect(service.active).toBe(true);
		expect(service.owner).toBe(firstClient);
	});

	it('should allow another client to start after release', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		service.release(firstClient);

		service.start(secondClient, SECOND_PAINT_ID);

		expect(service.owner).toBe(secondClient);
		expect(service.active).toBe(true);
	});

	it('should not create learning detections in normal mode', () => {
		expect(service.createDetection(UID)).toBeUndefined();
	});

	it('should create detections with the current target', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		expect(service.createDetection(UID)).toEqual({
			uid: UID,
			paintId: FIRST_PAINT_ID,
			revision: 1
		});
	});

	it('should use the new target after changing paints', () => {
		service.start(firstClient, FIRST_PAINT_ID);
		service.start(firstClient, SECOND_PAINT_ID);

		expect(service.createDetection(UID)).toEqual({
			uid: UID,
			paintId: SECOND_PAINT_ID,
			revision: 2
		});
	});

	it('should notify about actual state changes', () => {
		const listener = vi.fn();

		service.changed$.subscribe(listener);

		service.start(firstClient, FIRST_PAINT_ID);
		service.start(firstClient, FIRST_PAINT_ID);
		service.start(firstClient, SECOND_PAINT_ID);
		service.stop(firstClient);

		expect(listener).toHaveBeenCalledTimes(3);
	});

	it('should release the session on destruction', () => {
		service.start(firstClient, FIRST_PAINT_ID);

		service.onModuleDestroy();

		expect(service.active).toBe(false);
		expect(service.owner).toBeUndefined();
	});
});
