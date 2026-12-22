/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { PaintNfcTagRepository, PaintRepository } from '@application-platform/stream-suite-paint-data-access';
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Subscription } from 'rxjs';

import { PaintSelectionService } from '../paint/paint-selection.service';

import { NfcLearningService } from './nfc-learning.service';
import { NfcService } from './nfc.service';

/**
 * Resolves detected NFC tags to paints and triggers paint selections.
 */
@Injectable()
export class NfcPaintSelectionService implements OnModuleInit, OnModuleDestroy {
	private readonly logger = new Logger(NfcPaintSelectionService.name);

	private subscription: Subscription | undefined;

	constructor(
		private readonly nfcService: NfcService,
		private readonly paintNfcTagRepository: PaintNfcTagRepository,
		private readonly paintRepository: PaintRepository,
		private readonly paintSelectionService: PaintSelectionService,
		private readonly nfcLearningService: NfcLearningService
	) {}
	/**
	 * Subscribes to NFC tag detections.
	 */
	public onModuleInit(): void {
		if (this.subscription) {
			return;
		}

		this.subscription = this.nfcService.tagDetected$.subscribe((uid) => this.handleTagDetected(uid));
	}

	/**
	 * Releases the NFC tag detection subscription.
	 */
	public onModuleDestroy(): void {
		this.subscription?.unsubscribe();
		this.subscription = undefined;
	}

	private handleTagDetected(uid: string): void {
		if (this.nfcLearningService.active) {
			this.logger.debug(`Ignoring automatic paint selection during NFC learning: ${uid}`);

			return;
		}

		try {
			const tag = this.paintNfcTagRepository.findByUid(uid);

			if (!tag) {
				this.logger.debug(`Unknown NFC tag: ${uid}`);
				return;
			}

			const paint = this.paintRepository.findById(tag.paintId);

			if (!paint) {
				this.logger.warn(`Paint ${tag.paintId} associated with NFC tag ${uid} not found.`);

				return;
			}

			this.paintSelectionService.select(paint);

			this.logger.debug(`Selected paint ${paint.id} via NFC tag ${uid}`);
		} catch (error) {
			this.logger.error(`Failed to process NFC tag ${uid}.`, error);
		}
	}
}
