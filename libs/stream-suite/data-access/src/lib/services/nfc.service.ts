/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NfcEvent, type NfcStatus, type NfcTagDetection } from '@application-platform/stream-suite-paint-protocol';

import { WebSocketService } from './websocket.service';

/**
 * Provides reactive NFC reader status and tag detection events.
 */
@Injectable({
	providedIn: 'root'
})
export class NfcService {
	private readonly webSocketService = inject(WebSocketService);

	private readonly statusState = signal<NfcStatus | null>(null);

	public readonly connectionChanges$ = this.webSocketService.connectionChanges$;
	public readonly connected = this.webSocketService.connected;

	public readonly status = computed(() => (this.connected() ? this.statusState() : null));

	public readonly state = computed(() => this.status()?.state ?? null);

	public readonly readerName = computed(() => this.status()?.readerName ?? null);

	public readonly activeUid = computed(() => this.status()?.activeUid ?? null);

	public readonly lastUid = computed(() => this.status()?.lastUid ?? null);

	public readonly error = computed(() => this.status()?.error ?? null);

	public readonly readerConnected = computed(() => this.state() === 'connected');

	public readonly tagDetected$ = this.webSocketService.on<NfcTagDetection>(NfcEvent.TagDetected);

	public readonly tagsChanged$ = this.webSocketService.on<null>(NfcEvent.TagsChanged);

	constructor() {
		this.webSocketService.connectionChanges$.pipe(takeUntilDestroyed()).subscribe((connected) => {
			if (!connected) this.statusState.set(null);
		});
		this.webSocketService
			.on<NfcStatus>(NfcEvent.StatusChanged)
			.pipe(takeUntilDestroyed())
			.subscribe((status) => {
				this.statusState.set(status);
			});

		this.requestStatus();
	}

	/**
	 * Requests the current NFC reader status from the backend.
	 */
	public requestStatus(): void {
		this.webSocketService.sendWhenConnected(NfcEvent.GetStatus, null);
	}
}
