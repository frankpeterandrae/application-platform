/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NfcEvent, type NfcStatus, type NfcTagDetection } from '@application-platform/stream-suite-paint-protocol';
import { EMPTY, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';

import { NfcService } from './nfc.service';
import { WebSocketService } from './websocket.service';

const UID = '0431D66DD72A81';

const connectedStatus: NfcStatus = {
	state: 'connected',
	readerName: 'ACS ACR1552 1S CL Reader PICC 0',
	activeUid: null,
	lastUid: null,
	error: null
};

const activeTagStatus: NfcStatus = {
	...connectedStatus,
	activeUid: UID,
	lastUid: UID
};

describe('NfcService', () => {
	let service: NfcService;

	let statusChanged: Subject<NfcStatus>;
	let tagDetected: Subject<NfcTagDetection>;
	let tagsChanged: Subject<null>;

	const connected = signal(false);

	const webSocketService = {
		connectionChanges$: new Subject<boolean>(),
		connected: connected.asReadonly(),
		on: vi.fn(),
		sendWhenConnected: vi.fn()
	};

	beforeEach(async () => {
		vi.resetAllMocks();

		connected.set(false);

		statusChanged = new Subject<NfcStatus>();
		tagDetected = new Subject<NfcTagDetection>();
		tagsChanged = new Subject<null>();

		webSocketService.on.mockImplementation((event: string) => {
			switch (event) {
				case NfcEvent.StatusChanged:
					return statusChanged.asObservable();

				case NfcEvent.TagDetected:
					return tagDetected.asObservable();

				case NfcEvent.TagsChanged:
					return tagsChanged.asObservable();

				default:
					return EMPTY;
			}
		});

		await setupTestingModule({
			providers: [
				NfcService,
				{
					provide: WebSocketService,
					useValue: webSocketService
				}
			]
		});

		service = TestBed.inject(NfcService);
	});

	it('should start without a known NFC status', () => {
		expect(service.status()).toBeNull();
		expect(service.state()).toBeNull();
		expect(service.readerConnected()).toBe(false);
	});

	it('should request the current NFC status on creation', () => {
		expect(webSocketService.sendWhenConnected).toHaveBeenCalledExactlyOnceWith(NfcEvent.GetStatus, null);
	});

	it('should observe all required NFC events', () => {
		expect(webSocketService.on).toHaveBeenCalledWith(NfcEvent.StatusChanged);

		expect(webSocketService.on).toHaveBeenCalledWith(NfcEvent.TagDetected);

		expect(webSocketService.on).toHaveBeenCalledWith(NfcEvent.TagsChanged);
	});

	it('should expose the WebSocket connection state', () => {
		expect(service.connected()).toBe(false);

		connected.set(true);

		expect(service.connected()).toBe(true);
	});

	it('should expose the current NFC reader status', () => {
		connected.set(true);

		statusChanged.next(connectedStatus);

		expect(service.status()).toEqual(connectedStatus);
		expect(service.state()).toBe('connected');

		expect(service.readerName()).toBe(connectedStatus.readerName);

		expect(service.readerConnected()).toBe(true);
	});

	it('should expose detected tag UIDs', () => {
		connected.set(true);

		statusChanged.next(activeTagStatus);

		expect(service.activeUid()).toBe(UID);
		expect(service.lastUid()).toBe(UID);
	});

	it('should preserve the last UID when a tag is removed', () => {
		connected.set(true);

		statusChanged.next(activeTagStatus);

		statusChanged.next({
			...activeTagStatus,
			activeUid: null
		});

		expect(service.activeUid()).toBeNull();
		expect(service.lastUid()).toBe(UID);
	});

	it('should distinguish a disconnected reader from a disconnected server', () => {
		connected.set(true);

		statusChanged.next({
			...connectedStatus,
			state: 'disconnected',
			readerName: null
		});

		expect(service.connected()).toBe(true);
		expect(service.readerConnected()).toBe(false);
		expect(service.state()).toBe('disconnected');
	});

	it('should expose reader errors', () => {
		connected.set(true);

		statusChanged.next({
			...connectedStatus,
			state: 'error',
			error: 'Read failed'
		});

		expect(service.state()).toBe('error');
		expect(service.error()).toBe('Read failed');
	});

	it('should hide stale status when the server disconnects', () => {
		connected.set(true);

		statusChanged.next(activeTagStatus);

		expect(service.status()).toEqual(activeTagStatus);

		connected.set(false);
		webSocketService.connectionChanges$.next(false);
		connected.set(true);
		webSocketService.connectionChanges$.next(true);
		expect(service.status()).toBeNull();
		expect(service.activeUid()).toBeNull();
		expect(service.lastUid()).toBeNull();
		expect(service.readerConnected()).toBe(false);
	});

	it('should expose every NFC tag detection', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);

		tagDetected.next({ uid: UID });
		tagDetected.next({ uid: UID });

		expect(listener).toHaveBeenCalledTimes(2);
		expect(listener).toHaveBeenCalledWith({ uid: UID });
	});

	it('should expose NFC association changes', () => {
		const listener = vi.fn();

		service.tagsChanged$.subscribe(listener);

		tagsChanged.next(null);

		expect(listener).toHaveBeenCalledExactlyOnceWith(null);
	});

	it('should allow requesting the NFC status again', () => {
		webSocketService.sendWhenConnected.mockClear();

		service.requestStatus();

		expect(webSocketService.sendWhenConnected).toHaveBeenCalledExactlyOnceWith(NfcEvent.GetStatus, null);
	});

	it('should unsubscribe from status changes on destruction', () => {
		connected.set(true);

		statusChanged.next(connectedStatus);

		TestBed.resetTestingModule();

		statusChanged.next(activeTagStatus);

		expect(service.status()).toEqual(connectedStatus);
	});
});
