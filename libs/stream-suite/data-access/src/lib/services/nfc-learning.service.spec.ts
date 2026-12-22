/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
	NfcEvent,
	NfcLearningErrorCode,
	type NfcLearningError,
	type NfcLearningState,
	type NfcLearningTagDetection
} from '@application-platform/stream-suite-paint-protocol';
import { EMPTY, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';

import { NfcLearningService } from './nfc-learning.service';
import { WebSocketService } from './websocket.service';

const PAINT_ID = 'citadel:21-03';
const UID = '0431D66DD72A81';

const activeState: NfcLearningState = {
	active: true,
	owned: true,
	paintId: PAINT_ID,
	revision: 1
};

const detection: NfcLearningTagDetection = {
	uid: UID,
	paintId: PAINT_ID,
	revision: 1
};

describe('NfcLearningService', () => {
	let service: NfcLearningService;

	let stateChanged: Subject<NfcLearningState>;
	let errors: Subject<NfcLearningError>;
	let tagDetected: Subject<NfcLearningTagDetection>;

	const connected = signal(false);

	const webSocketService = {
		connectionChanges$: new Subject<boolean>(),
		connected: connected.asReadonly(),
		ready: signal(false).asReadonly(),
		on: vi.fn(),
		send: vi.fn(),
		sendWhenConnected: vi.fn()
	};

	beforeEach(async () => {
		vi.resetAllMocks();

		connected.set(false);

		stateChanged = new Subject<NfcLearningState>();
		errors = new Subject<NfcLearningError>();
		tagDetected = new Subject<NfcLearningTagDetection>();

		webSocketService.on.mockImplementation((event: string) => {
			switch (event) {
				case NfcEvent.LearningChanged:
					return stateChanged.asObservable();

				case NfcEvent.LearningError:
					return errors.asObservable();

				case NfcEvent.LearningTagDetected:
					return tagDetected.asObservable();

				default:
					return EMPTY;
			}
		});

		await setupTestingModule({
			providers: [
				NfcLearningService,
				{
					provide: WebSocketService,
					useValue: webSocketService
				}
			]
		});

		service = TestBed.inject(NfcLearningService);
	});

	it('should start without an active learning session', () => {
		expect(service.state()).toBeNull();
		expect(service.active()).toBe(false);
		expect(service.occupied()).toBe(false);
	});

	it('should request the learning state on creation', () => {
		expect(webSocketService.sendWhenConnected).toHaveBeenCalledExactlyOnceWith(NfcEvent.LearningGet, null);
	});

	it('should request activation of learning', () => {
		connected.set(true);

		webSocketService.send.mockReturnValueOnce(true);
		expect(service.start(PAINT_ID)).toBe(true);

		expect(webSocketService.send).toHaveBeenCalledExactlyOnceWith(NfcEvent.LearningStart, { paintId: PAINT_ID });
	});

	it('should report a start rejected by the WebSocket client', () => {
		connected.set(true);
		webSocketService.send.mockReturnValueOnce(false);
		expect(service.start(PAINT_ID)).toBe(false);
	});

	it('should wait for server confirmation before activating', () => {
		connected.set(true);

		service.start(PAINT_ID);

		expect(service.active()).toBe(false);

		stateChanged.next(activeState);

		expect(service.active()).toBe(true);
		expect(service.paintId()).toBe(PAINT_ID);
	});

	it('should expose sessions owned by other clients', () => {
		connected.set(true);

		stateChanged.next({
			...activeState,
			owned: false
		});

		expect(service.active()).toBe(false);
		expect(service.occupied()).toBe(true);
		expect(service.paintId()).toBeUndefined();
	});

	it('should request deactivation', () => {
		connected.set(true);

		service.stop();

		expect(webSocketService.send).toHaveBeenCalledExactlyOnceWith(NfcEvent.LearningStop, null);
	});

	it('should not send start requests while disconnected', () => {
		service.start(PAINT_ID);

		expect(webSocketService.send).not.toHaveBeenCalled();
	});

	it('should not send stop requests while disconnected', () => {
		service.stop();

		expect(webSocketService.send).not.toHaveBeenCalled();
	});

	it('should become inactive when the connection is lost', () => {
		connected.set(true);

		stateChanged.next(activeState);

		expect(service.active()).toBe(true);

		connected.set(false);
		webSocketService.connectionChanges$.next(false);
		connected.set(true);
		webSocketService.connectionChanges$.next(true);
		expect(webSocketService.send).not.toHaveBeenCalled();
		expect(service.active()).toBe(false);
		expect(service.state()).toBeNull();
		expect(service.paintId()).toBeUndefined();
	});

	it('should expose server errors', () => {
		const listener = vi.fn();

		service.error$.subscribe(listener);

		errors.next({
			code: NfcLearningErrorCode.BUSY
		});

		expect(listener).toHaveBeenCalledExactlyOnceWith({
			code: NfcLearningErrorCode.BUSY
		});
	});

	it('should emit detections matching the active session', () => {
		connected.set(true);

		stateChanged.next(activeState);

		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);

		tagDetected.next(detection);

		expect(listener).toHaveBeenCalledExactlyOnceWith(detection);
	});

	it('should ignore detections in normal mode', () => {
		connected.set(true);

		stateChanged.next({ active: false });

		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);

		tagDetected.next(detection);

		expect(listener).not.toHaveBeenCalled();
	});

	it('should ignore detections belonging to another owner', () => {
		connected.set(true);

		stateChanged.next({
			...activeState,
			owned: false
		});

		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);

		tagDetected.next(detection);

		expect(listener).not.toHaveBeenCalled();
	});

	it('should ignore outdated detection revisions', () => {
		connected.set(true);

		stateChanged.next({
			...activeState,
			revision: 2
		});

		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);

		tagDetected.next(detection);

		expect(listener).not.toHaveBeenCalled();
	});

	it('should ignore detections for another target paint', () => {
		connected.set(true);

		stateChanged.next(activeState);

		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);

		tagDetected.next({
			...detection,
			paintId: 'citadel:21-04'
		});

		expect(listener).not.toHaveBeenCalled();
	});
});
