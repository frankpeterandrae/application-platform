/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { PaintId } from '@application-platform/shared-paint';
import {
	NfcEvent,
	type NfcLearningError,
	type NfcLearningRequest,
	type NfcLearningState,
	type NfcLearningTagDetection
} from '@application-platform/stream-suite-paint-protocol';
import { filter } from 'rxjs';

import { WebSocketService } from './websocket.service';

/**
 * Provides the server-confirmed NFC learning state
 * and learning-specific tag detection events.
 */
@Injectable({
	providedIn: 'root'
})
export class NfcLearningService {
	private readonly webSocketService = inject(WebSocketService);

	private readonly learningState = signal<NfcLearningState | null>(null);

	public readonly connected = this.webSocketService.connected;
	public readonly ready = this.webSocketService.ready;

	public readonly state = computed(() => (this.connected() ? this.learningState() : null));

	public readonly active = computed(() => {
		const state = this.state();

		return state?.active === true && state.owned;
	});

	public readonly occupied = computed(() => {
		const state = this.state();

		return state?.active === true && !state.owned;
	});

	public readonly paintId = computed(() => {
		const state = this.state();

		return state?.active && state.owned ? state.paintId : undefined;
	});

	public readonly error$ = this.webSocketService.on<NfcLearningError>(NfcEvent.LearningError);

	public readonly tagDetected$ = this.webSocketService
		.on<NfcLearningTagDetection>(NfcEvent.LearningTagDetected)
		.pipe(filter((detection) => this.isCurrentDetection(detection)));

	constructor() {
		this.webSocketService.connectionChanges$.pipe(takeUntilDestroyed()).subscribe((connected) => {
			if (!connected) this.learningState.set(null);
		});
		this.webSocketService
			.on<NfcLearningState>(NfcEvent.LearningChanged)
			.pipe(takeUntilDestroyed())
			.subscribe((state) => {
				this.learningState.set(state);
			});

		this.requestState();
	}

	/**
	 * Requests the current learning state.
	 */
	public requestState(): void {
		this.webSocketService.sendWhenConnected(NfcEvent.LearningGet, null);
	}

	/**
	 * Requests activation or a target paint change.
	 *
	 * @param paintId The target paint.
	 * @returns Whether the start request was sent.
	 */
	public start(paintId: PaintId): boolean {
		if (!this.connected()) {
			return false;
		}

		const request: NfcLearningRequest = {
			paintId
		};

		return this.webSocketService.send(NfcEvent.LearningStart, request);
	}

	/**
	 * Requests deactivation of NFC learning.
	 */
	public stop(): void {
		if (!this.connected()) {
			return;
		}

		this.webSocketService.send(NfcEvent.LearningStop, null);
	}

	/**
	 * Determines whether a detection belongs to
	 * the currently owned learning state.
	 *
	 * @param detection The learning detection.
	 * @returns Whether it is still valid.
	 */
	public isCurrentDetection(detection: NfcLearningTagDetection): boolean {
		const state = this.state();

		return state?.active === true && state.owned && state.paintId === detection.paintId && state.revision === detection.revision;
	}
}
