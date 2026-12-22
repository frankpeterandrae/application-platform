/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Injectable, OnDestroy, signal } from '@angular/core';
import { StreamEvent } from '@application-platform/interfaces';
import { WebSocketClient } from '@application-platform/shared-websocket-client';
import { NfcEvent, PaintEvent } from '@application-platform/stream-suite-paint-protocol';
import { filter, map, Observable, Subject } from 'rxjs';

import { WebSocketMessage } from '../model/websocket-message';

/**
 * Manages the WebSocket connection to the backend.
 *
 * The service tracks the connection state, sends event messages and exposes
 * incoming event payloads as observables.
 */
@Injectable({
	providedIn: 'root'
})
export class WebSocketService implements OnDestroy {
	private readonly messageSubject = new Subject<WebSocketMessage<unknown>>();
	private readonly connectedState = signal(false);
	private readonly readyState = signal(false);
	public readonly connected = this.connectedState.asReadonly();
	public readonly ready = this.readyState.asReadonly();
	private readonly changes = new Subject<boolean>();
	public readonly connectionChanges$ = this.changes.asObservable();
	private readonly responses = new Map<string, string>([
		[PaintEvent.GetCurrent, PaintEvent.Changed],
		[StreamEvent.GetState, StreamEvent.StateChanged],
		[NfcEvent.GetStatus, NfcEvent.StatusChanged],
		[NfcEvent.LearningGet, NfcEvent.LearningChanged]
	]);
	private readonly queries = new Map<string, unknown>();
	private readonly pending = new Set<string>();
	private readonly client = new WebSocketClient('ws://localhost:3000/ws', {
		create: (url): WebSocket => new WebSocket(url),
		retry: (): boolean => true,
		idleTimeout: 45000,
		message: (data): void => this.handleMessage(data),
		state: (state): void => {
			const connected = state === 'connected';
			if (connected === this.connectedState()) return;
			this.connectedState.set(connected);
			this.pending.clear();
			if (connected) for (const [event, data] of this.queries) this.request(event, data);
			this.readyState.set(connected && !this.pending.size);
			this.changes.next(connected);
		}
	});

	constructor() {
		this.client.start();
	}

	/** Release the connection and complete subscribers. */
	public ngOnDestroy(): void {
		this.client.stop();
		this.changes.complete();
		this.messageSubject.complete();
	}

	/** Send only once the requested state is available. */
	public send<T>(event: string, data: T): boolean {
		return this.ready() && this.client.send(JSON.stringify({ event, data }));
	}

	/** Register idempotent state queries only. Never replay a command. */
	public sendWhenConnected<T>(event: string, data: T): void {
		if (!this.responses.has(event)) {
			this.send(event, data);
			return;
		}
		this.queries.set(event, data);
		this.request(event, data);
	}

	private request(event: string, data: unknown): void {
		const response = this.responses.get(event);
		if (response && this.client.send(JSON.stringify({ event, data }))) {
			this.pending.add(response);
			this.readyState.set(false);
		}
	}

	/**
	 * Observes payloads received for a specific WebSocket event.
	 *
	 * @param event The event name to observe.
	 * @template T The expected payload type.
	 * @returns An observable emitting payloads for the specified event.
	 */
	public on<T>(event: string): Observable<T> {
		return this.messageSubject.pipe(
			filter((message) => message.event === event),
			map((message) => message.data as T)
		);
	}

	private handleMessage(data: string): void {
		const message = JSON.parse(data) as WebSocketMessage<unknown>;

		this.messageSubject.next(message);
		if (this.pending.delete(message.event) && !this.pending.size) this.readyState.set(this.connected());
	}
}
