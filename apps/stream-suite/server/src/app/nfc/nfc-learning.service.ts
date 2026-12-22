/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { PaintId } from '@application-platform/shared-paint';
import { PaintRepository } from '@application-platform/stream-suite-paint-data-access';
import {
	NfcLearningErrorCode,
	type NfcLearningState,
	type NfcLearningTagDetection
} from '@application-platform/stream-suite-paint-protocol';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Subject } from 'rxjs';
import { WebSocket } from 'ws';

interface NfcLearningSession {
	readonly owner: WebSocket;
	readonly paintId: PaintId;
	readonly revision: number;
}

/**
 * Manages the temporary NFC learning session.
 *
 * Only the WebSocket client owning the session may
 * change its target or stop it.
 */
@Injectable()
export class NfcLearningService implements OnModuleDestroy {
	private readonly logger = new Logger(NfcLearningService.name);

	private readonly changedSubject = new Subject<void>();

	public readonly changed$ = this.changedSubject.asObservable();

	private session: NfcLearningSession | undefined;

	private revision = 0;

	constructor(private readonly paintRepository: PaintRepository) {}

	/**
	 * Indicates whether NFC learning is active.
	 */
	public get active(): boolean {
		return this.session !== undefined;
	}

	/**
	 * Returns the WebSocket connection owning the session.
	 */
	public get owner(): WebSocket | undefined {
		return this.session?.owner;
	}

	/**
	 * Returns the current state from the client's perspective.
	 *
	 * @param client The requesting client.
	 * @returns The current learning state.
	 */
	public getState(client: WebSocket): NfcLearningState {
		const session = this.session;

		if (!session) {
			return {
				active: false
			};
		}

		return {
			active: true,
			owned: session.owner === client,
			paintId: session.paintId,
			revision: session.revision
		};
	}

	/**
	 * Starts learning or changes its target paint.
	 *
	 * @param client The requesting client.
	 * @param paintId The target paint ID.
	 * @returns An error code when the operation is rejected.
	 */
	public start(client: WebSocket, paintId: unknown): NfcLearningErrorCode | undefined {
		if (this.session && this.session.owner !== client) {
			return NfcLearningErrorCode.BUSY;
		}

		if (!this.isPaintId(paintId)) {
			return NfcLearningErrorCode.INVALID_PAINT_ID;
		}

		try {
			if (!this.paintRepository.findById(paintId)) {
				return NfcLearningErrorCode.PAINT_NOT_FOUND;
			}
		} catch (error) {
			this.logger.error('Failed to validate NFC learning target.', error);

			return NfcLearningErrorCode.INTERNAL_ERROR;
		}

		if (this.session?.paintId === paintId) {
			return undefined;
		}

		this.session = {
			owner: client,
			paintId,
			revision: ++this.revision
		};

		this.logger.debug(`NFC learning active for paint ${paintId}.`);

		this.changedSubject.next();

		return undefined;
	}

	/**
	 * Stops learning when requested by its owner.
	 *
	 * @param client The requesting client.
	 * @returns An error code when the operation is rejected.
	 */
	public stop(client: WebSocket): NfcLearningErrorCode | undefined {
		if (!this.session) {
			return undefined;
		}

		if (this.session.owner !== client) {
			return NfcLearningErrorCode.NOT_OWNER;
		}

		this.reset();

		return undefined;
	}

	/**
	 * Releases the learning session when its owner disconnects.
	 *
	 * @param client The disconnected client.
	 */
	public release(client: WebSocket): void {
		if (this.session?.owner === client) {
			this.reset();
		}
	}

	/**
	 * Creates a detection event for the current learning target.
	 *
	 * @param uid The detected NFC tag UID.
	 * @returns The learning detection or undefined.
	 */
	public createDetection(uid: string): NfcLearningTagDetection | undefined {
		const session = this.session;

		if (!session) {
			return undefined;
		}

		return {
			uid,
			paintId: session.paintId,
			revision: session.revision
		};
	}

	/**
	 * Clears the learning session and completes the change notification stream.
	 */
	public onModuleDestroy(): void {
		this.session = undefined;

		this.changedSubject.complete();
	}

	private reset(): void {
		this.session = undefined;

		this.logger.debug('NFC learning stopped. Normal operation restored.');

		this.changedSubject.next();
	}

	private isPaintId(value: unknown): value is PaintId {
		return typeof value === 'string' && /^[^:\s]+:[^:\s]+$/.test(value);
	}
}
