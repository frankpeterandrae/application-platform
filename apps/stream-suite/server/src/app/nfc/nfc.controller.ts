/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { NfcUid, PaintId, PaintNfcTag } from '@application-platform/shared-paint';
import { PaintNfcTagRepository, PaintRepository } from '@application-platform/stream-suite-paint-data-access';
import { NfcStatus } from '@application-platform/stream-suite-paint-protocol';
import {
	BadRequestException,
	Body,
	ConflictException,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	NotFoundException,
	Param,
	Post,
	Put,
	Query
} from '@nestjs/common';

import { PaintNfcTagChangesService } from '../paint/paint-nfc-tag-changes.service';

import { NfcService } from './nfc.service';

/**
 * Provides access to NFC reader status and paint tag associations.
 */
@Controller('api/nfc')
export class NfcController {
	constructor(
		private readonly nfcService: NfcService,
		private readonly paintNfcTagRepository: PaintNfcTagRepository,
		private readonly paintRepository: PaintRepository,
		private readonly paintNfcTagChangesService: PaintNfcTagChangesService
	) {}

	/**
	 * Returns the current NFC reader status.
	 *
	 * @returns The NFC reader status.
	 */
	@Get('status')
	public getStatus(): NfcStatus {
		return this.nfcService.getStatus();
	}

	/**
	 * Retrieves NFC tag associations, optionally filtered by paint ID.
	 *
	 * @param paintId Optional paint ID used to filter associations.
	 * @returns All matching NFC tag associations.
	 */
	@Get('tags')
	public getTags(@Query('paintId') paintId?: string): PaintNfcTag[] {
		if (paintId === undefined) {
			return this.paintNfcTagRepository.findAll();
		}

		return this.paintNfcTagRepository.findByPaintId(this.validatePaintId(paintId));
	}

	/**
	 * Retrieves an NFC tag association by its UID.
	 *
	 * @param uid The NFC tag UID.
	 * @returns The requested NFC tag association.
	 */
	@Get('tags/:uid')
	public getTag(@Param('uid') uid: string): PaintNfcTag {
		return this.requireTag(this.normalizeUid(uid));
	}

	/**
	 * Creates a new NFC tag association.
	 *
	 * @param body The NFC tag association to create.
	 * @returns The created NFC tag association.
	 */
	@Post('tags')
	public createTag(@Body() body: unknown): PaintNfcTag {
		const payload = this.validateBody(body);
		const uid = this.normalizeUid(payload['uid']);
		const paintId = this.validatePaintId(payload['paintId']);

		if (this.paintNfcTagRepository.findByUid(uid)) {
			throw new ConflictException(`NFC tag already associated: ${uid}`);
		}

		this.requirePaint(paintId);

		const tag: PaintNfcTag = {
			uid,
			paintId
		};

		this.paintNfcTagRepository.insert(tag);
		this.paintNfcTagChangesService.notifyChanged();

		return tag;
	}

	/**
	 * Updates the paint associated with an existing NFC tag.
	 *
	 * @param uid The NFC tag UID.
	 * @param body The updated association payload.
	 * @returns The updated NFC tag association.
	 */
	@Put('tags/:uid')
	public updateTag(@Param('uid') uid: string, @Body() body: unknown): PaintNfcTag {
		const normalizedUid = this.normalizeUid(uid);
		const payload = this.validateBody(body);
		const paintId = this.validatePaintId(payload['paintId']);

		const existingTag = this.requireTag(normalizedUid);

		const expectedPaintId = payload['expectedPaintId'];

		if (expectedPaintId !== undefined && existingTag.paintId !== this.validatePaintId(expectedPaintId)) {
			throw new ConflictException('NFC tag association has changed.');
		}

		this.requirePaint(paintId);

		const tag: PaintNfcTag = {
			uid: normalizedUid,
			paintId
		};

		this.paintNfcTagRepository.update(tag);
		this.paintNfcTagChangesService.notifyChanged();

		return tag;
	}

	/**
	 * Deletes an NFC tag association.
	 *
	 * @param uid The NFC tag UID.
	 * @param expectedPaintId The expected current paint association.
	 */
	@Delete('tags/:uid')
	@HttpCode(HttpStatus.NO_CONTENT)
	public deleteTag(@Param('uid') uid: string, @Query('expectedPaintId') expectedPaintId?: string): void {
		const normalizedUid = this.normalizeUid(uid);
		const existingTag = this.requireTag(normalizedUid);

		if (expectedPaintId !== undefined && existingTag.paintId !== this.validatePaintId(expectedPaintId)) {
			throw new ConflictException('NFC tag association has changed.');
		}

		this.paintNfcTagRepository.delete(normalizedUid);
		this.paintNfcTagChangesService.notifyChanged();
	}

	private validateBody(body: unknown): Record<string, unknown> {
		if (body === null || typeof body !== 'object' || Array.isArray(body)) {
			throw new BadRequestException('Invalid NFC tag association payload.');
		}

		return body as Record<string, unknown>;
	}

	private normalizeUid(uid: unknown): string {
		if (typeof uid !== 'string') {
			throw new BadRequestException('Invalid NFC tag UID.');
		}

		try {
			return NfcUid.normalize(uid);
		} catch (error) {
			if (error instanceof TypeError) {
				throw new BadRequestException(error.message);
			}

			throw error;
		}
	}

	private validatePaintId(paintId: unknown): PaintId {
		if (typeof paintId !== 'string' || !/^[^:\s]+:[^:\s]+$/.test(paintId)) {
			throw new BadRequestException('Invalid paint ID.');
		}

		return paintId as PaintId;
	}

	private requireTag(uid: string): PaintNfcTag {
		const tag = this.paintNfcTagRepository.findByUid(uid);

		if (!tag) {
			throw new NotFoundException(`Paint NFC tag not found: ${uid}`);
		}

		return tag;
	}

	private requirePaint(paintId: PaintId): void {
		if (!this.paintRepository.findById(paintId)) {
			throw new NotFoundException(`Paint not found: ${paintId}`);
		}
	}
}
