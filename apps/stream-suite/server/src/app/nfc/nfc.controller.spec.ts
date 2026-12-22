/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint, PaintNfcTag } from '@application-platform/shared-paint';
import type { PaintNfcTagRepository, PaintRepository } from '@application-platform/stream-suite-paint-data-access';
import type { NfcStatus } from '@application-platform/stream-suite-paint-protocol';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PaintNfcTagChangesService } from '../paint/paint-nfc-tag-changes.service';

import { NfcController } from './nfc.controller';
import type { NfcService } from './nfc.service';

const UID = '0431D66DD72A81';
const SECOND_UID = '0431D66DD72A82';

const paint: Paint = {
	id: 'citadel:21-03',
	brand: 'citadel',
	sku: '21-03',
	name: 'Mephiston Red',
	mainColor: '#991115',
	colorGroups: ['red']
};

const secondPaint: Paint = {
	id: 'citadel:21-04',
	brand: 'citadel',
	sku: '21-04',
	name: 'Test Paint',
	mainColor: '#123456',
	colorGroups: []
};

const tag: PaintNfcTag = {
	uid: UID,
	paintId: paint.id
};

const secondTag: PaintNfcTag = {
	uid: SECOND_UID,
	paintId: paint.id
};

const status: NfcStatus = {
	state: 'connected',
	readerName: 'ACS ACR1552 1S CL Reader PICC 0',
	activeUid: null,
	lastUid: UID,
	error: null
};

describe('NfcController', () => {
	let controller: NfcController;

	const nfcService = {
		getStatus: vi.fn()
	};

	const paintNfcTagChangesService = {
		notifyChanged: vi.fn()
	};

	const paintNfcTagRepository = {
		findAll: vi.fn(),
		findByUid: vi.fn(),
		findByPaintId: vi.fn(),
		insert: vi.fn(),
		update: vi.fn(),
		delete: vi.fn()
	};

	const paintRepository = {
		findById: vi.fn()
	};

	beforeEach(() => {
		vi.resetAllMocks();

		nfcService.getStatus.mockReturnValue(status);

		controller = new NfcController(
			nfcService as unknown as NfcService,
			paintNfcTagRepository as unknown as PaintNfcTagRepository,
			paintRepository as unknown as PaintRepository,
			paintNfcTagChangesService as unknown as PaintNfcTagChangesService
		);
	});

	describe('getStatus', () => {
		it('should return the current NFC reader status', () => {
			expect(controller.getStatus()).toEqual(status);

			expect(nfcService.getStatus).toHaveBeenCalledOnce();
		});

		it('should return the disabled reader status', () => {
			const disabledStatus: NfcStatus = {
				state: 'disabled',
				readerName: null,
				activeUid: null,
				lastUid: null,
				error: null
			};

			nfcService.getStatus.mockReturnValue(disabledStatus);

			expect(controller.getStatus()).toEqual(disabledStatus);
		});
	});

	describe('getTags', () => {
		it('should return all NFC tag associations', () => {
			paintNfcTagRepository.findAll.mockReturnValue([tag, secondTag]);

			expect(controller.getTags()).toEqual([tag, secondTag]);

			expect(paintNfcTagRepository.findAll).toHaveBeenCalledOnce();

			expect(paintNfcTagRepository.findByPaintId).not.toHaveBeenCalled();
		});

		it('should return an empty array without associations', () => {
			paintNfcTagRepository.findAll.mockReturnValue([]);

			expect(controller.getTags()).toEqual([]);
		});

		it('should filter associations by paint ID', () => {
			paintNfcTagRepository.findByPaintId.mockReturnValue([tag, secondTag]);

			expect(controller.getTags(paint.id)).toEqual([tag, secondTag]);

			expect(paintNfcTagRepository.findByPaintId).toHaveBeenCalledExactlyOnceWith(paint.id);

			expect(paintNfcTagRepository.findAll).not.toHaveBeenCalled();
		});

		it('should return no associations for an unknown paint', () => {
			paintNfcTagRepository.findByPaintId.mockReturnValue([]);

			expect(controller.getTags('unknown:1')).toEqual([]);
		});

		it.each(['', 'invalid', 'citadel:', ':21-03', 'citadel:21:03'])('should reject invalid paint filter %s', (paintId) => {
			expect(() => controller.getTags(paintId)).toThrow(BadRequestException);

			expect(paintNfcTagRepository.findByPaintId).not.toHaveBeenCalled();
		});
	});

	describe('getTag', () => {
		it('should return an existing association', () => {
			paintNfcTagRepository.findByUid.mockReturnValue(tag);

			expect(controller.getTag(UID)).toEqual(tag);

			expect(paintNfcTagRepository.findByUid).toHaveBeenCalledExactlyOnceWith(UID);
		});

		it('should normalize the requested UID', () => {
			paintNfcTagRepository.findByUid.mockReturnValue(tag);

			expect(controller.getTag('04:31:d6:6d:d7:2a:81')).toEqual(tag);

			expect(paintNfcTagRepository.findByUid).toHaveBeenCalledExactlyOnceWith(UID);
		});

		it('should reject an unknown tag', () => {
			expect(() => controller.getTag(UID)).toThrow(NotFoundException);
		});

		it('should reject an invalid UID', () => {
			expect(() => controller.getTag('INVALID')).toThrow(BadRequestException);

			expect(paintNfcTagRepository.findByUid).not.toHaveBeenCalled();
		});
	});

	describe('createTag', () => {
		beforeEach(() => {
			paintRepository.findById.mockReturnValue(paint);
		});

		it('should create a new NFC tag association', () => {
			expect(controller.createTag(tag)).toEqual(tag);

			expect(paintRepository.findById).toHaveBeenCalledExactlyOnceWith(paint.id);

			expect(paintNfcTagRepository.insert).toHaveBeenCalledExactlyOnceWith(tag);
		});

		it('should normalize the UID before inserting', () => {
			const body = {
				...tag,
				uid: '04:31:d6:6d:d7:2a:81'
			};

			expect(controller.createTag(body)).toEqual(tag);

			expect(paintNfcTagRepository.insert).toHaveBeenCalledExactlyOnceWith(tag);
		});

		it('should reject an already associated UID', () => {
			paintNfcTagRepository.findByUid.mockReturnValue(tag);

			expect(() =>
				controller.createTag({
					uid: UID.toLowerCase(),
					paintId: secondPaint.id
				})
			).toThrow(ConflictException);

			expect(paintNfcTagRepository.insert).not.toHaveBeenCalled();
		});

		it('should reject a duplicate association for the same paint', () => {
			paintNfcTagRepository.findByUid.mockReturnValue(tag);

			expect(() => controller.createTag(tag)).toThrow(ConflictException);

			expect(paintNfcTagRepository.insert).not.toHaveBeenCalled();
		});

		it('should reject an unknown paint', () => {
			paintRepository.findById.mockReturnValue(undefined);

			expect(() =>
				controller.createTag({
					uid: UID,
					paintId: 'unknown:1'
				})
			).toThrow(NotFoundException);

			expect(paintNfcTagRepository.insert).not.toHaveBeenCalled();
		});

		it('should allow creation while the reader is disabled', () => {
			nfcService.getStatus.mockReturnValue({
				state: 'disabled',
				readerName: null,
				activeUid: null,
				lastUid: null,
				error: null
			});

			expect(controller.createTag(tag)).toEqual(tag);

			expect(paintNfcTagRepository.insert).toHaveBeenCalledExactlyOnceWith(tag);
		});

		it('should ignore additional payload properties', () => {
			const body = {
				...tag,
				extraProperty: 'ignored'
			};

			expect(controller.createTag(body)).toEqual(tag);

			expect(paintNfcTagRepository.insert).toHaveBeenCalledExactlyOnceWith(tag);
		});

		it.each([
			undefined,
			null,
			[],
			'invalid',
			123,
			{},
			{ uid: UID },
			{ paintId: paint.id },
			{ uid: null, paintId: paint.id },
			{ uid: 123, paintId: paint.id },
			{ uid: 'INVALID', paintId: paint.id },
			{ uid: UID, paintId: null },
			{ uid: UID, paintId: 123 },
			{ uid: UID, paintId: 'invalid' },
			{ uid: UID, paintId: '' }
		])('should reject invalid creation payload %j', (body) => {
			expect(() => controller.createTag(body)).toThrow(BadRequestException);

			expect(paintNfcTagRepository.insert).not.toHaveBeenCalled();
		});

		it('should propagate unexpected repository errors', () => {
			paintNfcTagRepository.insert.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() => controller.createTag(tag)).toThrow('Database error');
		});

		it('should notify subscribers after creating an association', () => {
			controller.createTag(tag);

			expect(paintNfcTagChangesService.notifyChanged).toHaveBeenCalledOnce();

			expect(paintNfcTagRepository.insert).toHaveBeenCalledBefore(paintNfcTagChangesService.notifyChanged);
		});

		it('should not notify subscribers when creation fails', () => {
			paintNfcTagRepository.insert.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() => controller.createTag(tag)).toThrow('Database error');

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});

		it('should not notify subscribers for duplicate tags', () => {
			paintNfcTagRepository.findByUid.mockReturnValue(tag);

			expect(() => controller.createTag(tag)).toThrow(ConflictException);

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});
	});

	describe('updateTag', () => {
		beforeEach(() => {
			paintNfcTagRepository.findByUid.mockReturnValue(tag);

			paintRepository.findById.mockReturnValue(secondPaint);
		});

		it('should update the associated paint', () => {
			const expected: PaintNfcTag = {
				uid: UID,
				paintId: secondPaint.id
			};

			const result = controller.updateTag(UID, {
				paintId: secondPaint.id
			});

			expect(result).toEqual(expected);

			expect(paintNfcTagRepository.update).toHaveBeenCalledExactlyOnceWith(expected);
		});

		it('should normalize the UID before updating', () => {
			const result = controller.updateTag(UID.toLowerCase(), { paintId: secondPaint.id });

			expect(result).toEqual({
				uid: UID,
				paintId: secondPaint.id
			});

			expect(paintNfcTagRepository.findByUid).toHaveBeenCalledExactlyOnceWith(UID);
		});

		it('should use the route UID instead of the payload UID', () => {
			const result = controller.updateTag(UID, {
				uid: SECOND_UID,
				paintId: secondPaint.id
			});

			expect(result).toEqual({
				uid: UID,
				paintId: secondPaint.id
			});

			expect(paintNfcTagRepository.update).toHaveBeenCalledExactlyOnceWith(result);
		});

		it('should reject an unknown NFC tag', () => {
			paintNfcTagRepository.findByUid.mockReturnValue(undefined);

			expect(() =>
				controller.updateTag(UID, {
					paintId: secondPaint.id
				})
			).toThrow(NotFoundException);

			expect(paintNfcTagRepository.update).not.toHaveBeenCalled();
		});

		it('should reject an unknown paint', () => {
			paintRepository.findById.mockReturnValue(undefined);

			expect(() =>
				controller.updateTag(UID, {
					paintId: 'unknown:1'
				})
			).toThrow(NotFoundException);

			expect(paintNfcTagRepository.update).not.toHaveBeenCalled();
		});

		it('should reject an invalid route UID', () => {
			expect(() =>
				controller.updateTag('INVALID', {
					paintId: secondPaint.id
				})
			).toThrow(BadRequestException);

			expect(paintNfcTagRepository.update).not.toHaveBeenCalled();
		});

		it.each([null, undefined, [], {}, { paintId: null }, { paintId: 123 }, { paintId: 'invalid' }])(
			'should reject invalid update payload %j',
			(body) => {
				expect(() => controller.updateTag(UID, body)).toThrow(BadRequestException);

				expect(paintNfcTagRepository.update).not.toHaveBeenCalled();
			}
		);

		it('should propagate unexpected repository errors', () => {
			paintNfcTagRepository.update.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() =>
				controller.updateTag(UID, {
					paintId: secondPaint.id
				})
			).toThrow('Database error');
		});

		it('should notify subscribers after updating an association', () => {
			controller.updateTag(UID, {
				paintId: secondPaint.id
			});

			expect(paintNfcTagChangesService.notifyChanged).toHaveBeenCalledOnce();

			expect(paintNfcTagRepository.update).toHaveBeenCalledBefore(paintNfcTagChangesService.notifyChanged);
		});

		it('should not notify subscribers when updating fails', () => {
			paintNfcTagRepository.update.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() =>
				controller.updateTag(UID, {
					paintId: secondPaint.id
				})
			).toThrow('Database error');

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});

		it('should update the association when the expected paint matches', () => {
			const result = controller.updateTag(UID, {
				paintId: secondPaint.id,
				expectedPaintId: paint.id
			});

			expect(result).toEqual({
				uid: UID,
				paintId: secondPaint.id
			});

			expect(paintNfcTagRepository.update).toHaveBeenCalledExactlyOnceWith(result);

			expect(paintNfcTagChangesService.notifyChanged).toHaveBeenCalledOnce();
		});

		it('should reject reassignment when the association has changed', () => {
			expect(() =>
				controller.updateTag(UID, {
					paintId: secondPaint.id,
					expectedPaintId: 'citadel:21-99'
				})
			).toThrow(ConflictException);

			expect(paintNfcTagRepository.update).not.toHaveBeenCalled();

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});

		it('should reject an invalid expected paint ID', () => {
			expect(() =>
				controller.updateTag(UID, {
					paintId: secondPaint.id,
					expectedPaintId: 'invalid'
				})
			).toThrow(BadRequestException);

			expect(paintNfcTagRepository.update).not.toHaveBeenCalled();

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});
	});

	describe('deleteTag', () => {
		beforeEach(() => {
			paintNfcTagRepository.findByUid.mockReturnValue(tag);
		});

		it('should delete an existing association', () => {
			controller.deleteTag(UID);

			expect(paintNfcTagRepository.delete).toHaveBeenCalledExactlyOnceWith(UID);
		});

		it('should normalize the UID before deleting', () => {
			controller.deleteTag(UID.toLowerCase());

			expect(paintNfcTagRepository.delete).toHaveBeenCalledExactlyOnceWith(UID);
		});

		it('should reject an unknown tag', () => {
			paintNfcTagRepository.findByUid.mockReturnValue(undefined);

			expect(() => controller.deleteTag(UID)).toThrow(NotFoundException);

			expect(paintNfcTagRepository.delete).not.toHaveBeenCalled();
		});

		it('should reject an invalid UID', () => {
			expect(() => controller.deleteTag('INVALID')).toThrow(BadRequestException);

			expect(paintNfcTagRepository.delete).not.toHaveBeenCalled();
		});

		it('should propagate unexpected repository errors', () => {
			paintNfcTagRepository.delete.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() => controller.deleteTag(UID)).toThrow('Database error');
		});

		it('should notify subscribers after deleting an association', () => {
			controller.deleteTag(UID);

			expect(paintNfcTagChangesService.notifyChanged).toHaveBeenCalledOnce();

			expect(paintNfcTagRepository.delete).toHaveBeenCalledBefore(paintNfcTagChangesService.notifyChanged);
		});

		it('should not notify subscribers when deletion fails', () => {
			paintNfcTagRepository.delete.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() => controller.deleteTag(UID)).toThrow('Database error');

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});

		it('should delete a tag when the expected paint matches', () => {
			controller.deleteTag(UID, paint.id);

			expect(paintNfcTagRepository.delete).toHaveBeenCalledExactlyOnceWith(UID);

			expect(paintNfcTagChangesService.notifyChanged).toHaveBeenCalledOnce();
		});

		it('should reject deletion when the association has changed', () => {
			paintNfcTagRepository.findByUid.mockReturnValue({
				...tag,
				paintId: secondPaint.id
			});

			expect(() => controller.deleteTag(UID, paint.id)).toThrow(ConflictException);

			expect(paintNfcTagRepository.delete).not.toHaveBeenCalled();

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});

		it('should reject an invalid expected paint ID', () => {
			expect(() => controller.deleteTag(UID, 'invalid')).toThrow(BadRequestException);

			expect(paintNfcTagRepository.delete).not.toHaveBeenCalled();

			expect(paintNfcTagChangesService.notifyChanged).not.toHaveBeenCalled();
		});
	});
});
