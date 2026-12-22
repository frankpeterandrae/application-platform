/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { NfcUid } from '@application-platform/shared-paint';
import { NfcStatus } from '@application-platform/stream-suite-paint-protocol';
import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { BehaviorSubject, Subject, Subscription } from 'rxjs';

import { NfcReader } from './nfc-reader';
import { NfcConfig } from './nfc.config';
import { NfcReaderEvent } from './nfc.model';

/**
 * Manages NFC reader state and tag detection.
 */
@Injectable()
export class NfcService implements OnApplicationBootstrap, OnModuleDestroy {
	private readonly logger = new Logger(NfcService.name);

	private readonly status = new BehaviorSubject<NfcStatus>({
		state: 'disabled',
		readerName: null,
		activeUid: null,
		lastUid: null,
		error: null
	});

	private readonly tagDetected = new Subject<string>();

	private subscription: Subscription | undefined;

	public readonly status$ = this.status.asObservable();
	public readonly tagDetected$ = this.tagDetected.asObservable();

	constructor(
		private readonly config: NfcConfig,
		private readonly reader: NfcReader
	) {}

	/**
	 * Starts the NFC interation after application initialization.
	 */
	public onApplicationBootstrap(): void {
		if (!this.config.enabled || this.subscription) {
			return;
		}

		this.updateStatus({ state: 'disconnected' });

		this.subscription = this.reader.events$.subscribe((event) => this.handleReaderEvent(event));

		try {
			this.reader.start();
		} catch (error) {
			this.handleError(error instanceof Error ? error : new Error(String(error)));
		}
	}

	/**
	 * Stops the NFC interaction when the module is destroyed.
	 */
	public onModuleDestroy(): void {
		this.subscription?.unsubscribe();
		this.subscription = undefined;

		try {
			this.reader.stop();
		} catch (error) {
			this.logger.error('Failed to stop NFC reader.', error);
		}

		this.updateStatus({ state: 'disabled', readerName: null, activeUid: null, lastUid: null, error: null });

		this.tagDetected.complete();
		this.status.complete();
	}

	/**
	 * Returns the current NFC status.
	 * @returns A snapshot of the current status.
	 */
	public getStatus(): NfcStatus {
		return { ...this.status.getValue() };
	}

	private handleReaderEvent(event: NfcReaderEvent): void {
		switch (event.type) {
			case 'connected':
				this.logger.log(`NFC reader connected: ${event.readerName}`);

				this.updateStatus({ state: 'connected', readerName: event.readerName, activeUid: null, error: null });
				break;
			case 'disconnected':
				this.logger.log(`NFC reader disconnected: ${event.readerName}`);

				this.updateStatus({ state: 'disconnected', readerName: null, activeUid: null, error: null });
				break;
			case 'card':
				this.handleCard(event.readerName, event.uid);
				break;
			case 'card.removed':
				this.updateStatus({ activeUid: null });
				break;
			case 'error':
				this.handleError(event.error);
				break;
		}
	}

	private handleCard(readerName: string, rawUid: string): void {
		let uid: string;

		try {
			uid = NfcUid.normalize(rawUid);
		} catch (error) {
			this.handleError(error instanceof Error ? error : new Error(String(error)));
			return;
		}

		const alreadyActive = this.status.value.activeUid === uid;

		this.updateStatus({
			state: 'connected',
			readerName,
			activeUid: uid,
			lastUid: uid,
			error: null
		});

		if (alreadyActive) {
			return;
		}

		this.logger.debug(`NFC tag detected: ${uid}`);
		this.tagDetected.next(uid);
	}

	private handleError(error: Error): void {
		this.logger.error(`NFC reader error: ${error.message}`);

		this.updateStatus({ state: 'error', error: error.message });
	}

	private updateStatus(partial: Partial<NfcStatus>): void {
		const current = this.status.value;
		const next = { ...current, ...partial };

		if (
			current.state === next.state &&
			current.readerName === next.readerName &&
			current.activeUid === next.activeUid &&
			current.lastUid === next.lastUid &&
			current.error === next.error
		) {
			return;
		}

		this.status.next(next);
	}
}
