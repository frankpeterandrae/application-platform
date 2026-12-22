/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint, PaintBrandDefinition, PaintId } from '@application-platform/shared-paint';
import { WebSocketClient, type ConnectionState } from '@application-platform/shared-websocket-client';
import { PaintEvent } from '@application-platform/stream-suite-paint-protocol';
import { WebSocket } from 'ws';

const STREAM_OVERLAY_URL = 'http://localhost:3000';
const STREAM_OVERLAY_WS_URL = 'ws://localhost:3000/ws';

/**
 * Loads paint-selector data from the Stream Suite Server.
 */
export class StreamOverlayClient {
	private requests = new AbortController();
	private readonly socket = new WebSocketClient(STREAM_OVERLAY_WS_URL, {
		create: (url): WebSocket => {
			const socket = new WebSocket(url);
			// ws emits an asynchronous error when a pending handshake is cancelled.
			socket.once('error', () => undefined);
			return socket;
		},
		retry: (code, established): boolean => established && code !== 1001,
		idleTimeout: 45000,
		state: (state): void => {
			if (state !== 'connected') {
				this.requests.abort();
				this.requests = new AbortController();
			}
			this.onState(state);
		},
		message: (data): void => {
			const message = JSON.parse(data) as { event: string };
			if (message.event === PaintEvent.Changed) this.onPaintChanged();
		}
	});
	constructor(
		private readonly onState: (state: ConnectionState) => void,
		private readonly onPaintChanged: () => void
	) {}

	/** Start the connection on demand. */
	public start(): void {
		this.socket.start();
	}

	/** Cancel reconnect attempts and close the connection. */
	public stop(): void {
		this.socket.stop();
	}

	/**
	 * Gets the brands from the server
	 */
	public async getBrands(): Promise<PaintBrandDefinition[]> {
		return this.get<PaintBrandDefinition[]>('/api/paint-brands');
	}

	/**
	 * Gets the paints from the server
	 */
	public async getPaints(): Promise<Paint[]> {
		return this.get<Paint[]>('/api/paints');
	}

	/**
	 * Gets the recent paints from the server
	 */
	public async getRecentPaints(): Promise<PaintId[]> {
		return this.get<PaintId[]>('/api/recent');
	}

	/**
	 * Sends a paint selection event to the Stream Suite Server.
	 * @param paint The selected paint to send.
	 */
	public selectPaint(paint: Paint): void {
		this.send(PaintEvent.Select, paint);
	}

	/**
	 * Clears the paint selection on the Stream Suite Server.
	 */
	public clearPaint(): void {
		this.send(PaintEvent.Clear, undefined);
	}

	private send<T>(event: string, data: T): void {
		this.socket.send(JSON.stringify({ event, data }));
	}

	private async get<T>(path: string): Promise<T> {
		const response = await fetch(`${STREAM_OVERLAY_URL}${path}`, {
			signal: AbortSignal.any([this.requests.signal, AbortSignal.timeout(10000)])
		});

		if (!response.ok) {
			throw new Error(`Request failed: ${response.status} ${response.statusText}`);
		}

		return response.json() as Promise<T>;
	}
}
