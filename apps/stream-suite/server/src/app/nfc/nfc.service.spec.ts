/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Subject } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { NfcReader } from './nfc-reader';
import type { NfcConfig } from './nfc.config';
import type { NfcReaderEvent } from './nfc.model';
import { NfcService } from './nfc.service';

const READER_NAME = 'ACS ACR1552 1S CL Reader PICC 0';
const UID = '0431D66DD72A81';
const SECOND_UID = '0431D66DD72A82';

class MockNfcReader implements NfcReader {
	public readonly events = new Subject<NfcReaderEvent>();
	public readonly events$ = this.events.asObservable();

	public readonly start = vi.fn();
	public readonly stop = vi.fn();
}

describe('NfcService', () => {
	let reader: MockNfcReader;
	let service: NfcService;

	function connect(): void {
		reader.events.next({
			type: 'connected',
			readerName: READER_NAME
		});
	}

	function disconnect(): void {
		reader.events.next({
			type: 'disconnected',
			readerName: READER_NAME
		});
	}

	function detectCard(uid = UID): void {
		reader.events.next({
			type: 'card',
			readerName: READER_NAME,
			uid
		});
	}

	function removeCard(): void {
		reader.events.next({
			type: 'card.removed',
			readerName: READER_NAME
		});
	}

	beforeEach(() => {
		reader = new MockNfcReader();

		const config: NfcConfig = {
			enabled: true,
			readerName: 'PICC'
		};

		service = new NfcService(config, reader);
	});

	afterEach(() => {
		service.onModuleDestroy();
	});

	it('should start the reader when enabled', () => {
		service.onApplicationBootstrap();

		expect(reader.start).toHaveBeenCalledOnce();
		expect(service.getStatus().state).toBe('disconnected');
	});

	it('should not start the reader twice', () => {
		service.onApplicationBootstrap();
		service.onApplicationBootstrap();

		expect(reader.start).toHaveBeenCalledOnce();
	});

	it('should not start the reader when disabled', () => {
		service = new NfcService(
			{
				enabled: false,
				readerName: 'PICC'
			},
			reader
		);

		service.onApplicationBootstrap();

		expect(reader.start).not.toHaveBeenCalled();
		expect(service.getStatus().state).toBe('disabled');
	});

	it('should detect a connected reader', () => {
		service.onApplicationBootstrap();

		connect();

		expect(service.getStatus()).toEqual({
			state: 'connected',
			readerName: READER_NAME,
			activeUid: null,
			lastUid: null,
			error: null
		});
	});

	it('should emit the detected tag UID', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);
		service.onApplicationBootstrap();

		connect();
		detectCard();

		expect(listener).toHaveBeenCalledExactlyOnceWith(UID);
		expect(service.getStatus().activeUid).toBe(UID);
		expect(service.getStatus().lastUid).toBe(UID);
	});

	it('should normalize the UID', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);
		service.onApplicationBootstrap();

		connect();
		detectCard('04:31:d6:6d:d7:2a:81');

		expect(listener).toHaveBeenCalledExactlyOnceWith(UID);
	});

	it('should ignore repeated detection of an active tag', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);
		service.onApplicationBootstrap();

		connect();

		detectCard();
		detectCard();
		detectCard();

		expect(listener).toHaveBeenCalledTimes(1);
	});

	it('should allow detection again after card removal', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);
		service.onApplicationBootstrap();

		connect();

		detectCard();
		removeCard();
		detectCard();

		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('should preserve the last UID after card removal', () => {
		service.onApplicationBootstrap();

		connect();
		detectCard();
		removeCard();

		expect(service.getStatus().activeUid).toBeNull();
		expect(service.getStatus().lastUid).toBe(UID);
	});

	it('should detect a different UID', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);
		service.onApplicationBootstrap();

		connect();

		detectCard();
		detectCard(SECOND_UID);

		expect(listener.mock.calls).toEqual([[UID], [SECOND_UID]]);
	});

	it('should reject invalid UIDs', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);
		service.onApplicationBootstrap();

		connect();
		detectCard('INVALID');

		expect(listener).not.toHaveBeenCalled();
		expect(service.getStatus().state).toBe('error');
	});

	it('should clear the active UID on disconnection', () => {
		service.onApplicationBootstrap();

		connect();
		detectCard();
		disconnect();

		expect(service.getStatus()).toEqual({
			state: 'disconnected',
			readerName: null,
			activeUid: null,
			lastUid: UID,
			error: null
		});
	});

	it('should accept tags after reconnection', () => {
		const listener = vi.fn();

		service.tagDetected$.subscribe(listener);
		service.onApplicationBootstrap();

		connect();
		detectCard();
		disconnect();

		connect();
		detectCard();

		expect(listener).toHaveBeenCalledTimes(2);
		expect(service.getStatus().state).toBe('connected');
	});

	it('should handle reader errors', () => {
		service.onApplicationBootstrap();

		connect();

		reader.events.next({
			type: 'error',
			readerName: READER_NAME,
			error: new Error('Read failed')
		});

		expect(service.getStatus().state).toBe('error');
		expect(service.getStatus().error).toBe('Read failed');
	});

	it('should recover after a successful card detection', () => {
		service.onApplicationBootstrap();

		connect();

		reader.events.next({
			type: 'error',
			readerName: READER_NAME,
			error: new Error('Read failed')
		});

		detectCard();

		expect(service.getStatus().state).toBe('connected');
		expect(service.getStatus().error).toBeNull();
	});

	it('should handle initialization errors', () => {
		reader.start.mockImplementation(() => {
			throw new Error('PC/SC unavailable');
		});

		expect(() => {
			service.onApplicationBootstrap();
		}).not.toThrow();

		expect(service.getStatus().state).toBe('error');
		expect(service.getStatus().error).toBe('PC/SC unavailable');
	});

	it('should stop the reader during shutdown', () => {
		service.onApplicationBootstrap();
		service.onModuleDestroy();

		expect(reader.stop).toHaveBeenCalledOnce();
	});

	it('should return an independent status snapshot', () => {
		const status = service.getStatus();

		Object.assign(status, { state: 'error' });

		expect(service.getStatus().state).toBe('disabled');
	});
});
