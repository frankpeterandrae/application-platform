/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { computed, inject, Injectable, signal } from '@angular/core';
import {
	MessageValidator,
	PROTOCOL_VERSION,
	Z21CommandName,
	Z21ServerMessageName,
	type ClientToServer,
	type CvRead,
	type CvResult,
	type CvWrite,
	type ServerToClient
} from '@application-platform/protocol';
import { Logger } from '@application-platform/shared-ui';

type CvRequest = CvRead | CvWrite;

type PendingRequest = {
	resolve: (message: CvResult) => void;
	reject: (error: Error) => void;
	timer: ReturnType<typeof setTimeout>;
};

type MessageHandler = (message: ServerToClient) => void;

/**
 * Service that manages a WebSocket connection to the server.
 * Provides methods to send messages, make requests, and handle incoming messages.
 */
@Injectable({
	providedIn: 'root'
})
export class WsClientService {
	private readonly logger = inject(Logger);

	public readonly status = signal<'disconnected' | 'connected'>('disconnected');

	private readonly messages = signal<ServerToClient[]>([]);
	public readonly lastMessage = computed(() => JSON.stringify(this.messages(), null, 2));

	private ws?: WebSocket;

	private readonly pending = new Map<string, PendingRequest>();

	private readonly handlers = new Set<MessageHandler>();

	constructor() {
		this.connect();
	}

	/**
	 * Registers a message handler that will be called for every incoming message.
	 * @param handler - The message handler function
	 * @returns A function to unregister the handler
	 */
	public onMessage(handler: MessageHandler): () => void {
		this.handlers.add(handler);
		return () => this.handlers.delete(handler);
	}

	private emit(message: ServerToClient): void {
		for (const handler of this.handlers) {
			handler(message);
		}
	}

	private connect(): void {
		const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
		this.ws = new WebSocket(`${protocol}//${location.host}/ws`);

		this.ws.onopen = (): void => {
			this.status.set('connected');

			const requestId = crypto.randomUUID();

			this.send({
				type: Z21CommandName.SESSION_HELLO,
				payload: {
					protocolVersion: PROTOCOL_VERSION,
					clientName: 'ui',
					requestId
				}
			});
		};

		this.ws.onclose = (): void => {
			this.status.set('disconnected');
			this.rejectPendingRequests(new Error('WebSocket connection closed'));
		};

		this.ws.onmessage = (event): void => {
			this.handleMessage(event);
		};
	}

	/**
	 * Sends a protocol message when the WebSocket connection is open.
	 */
	public send(message: ClientToServer): boolean {
		if (this.ws?.readyState !== WebSocket.OPEN) {
			return false;
		}

		this.ws.send(JSON.stringify(message));
		return true;
	}

	/**
	 * Sends a CV read or write request.
	 *
	 * @param messageBuilder - Builds the CV command using the generated request ID.
	 * @param options - Optional request timeout in milliseconds.
	 * @returns A promise that resolves with the matching CV result.
	 */
	public request(messageBuilder: (requestId: string) => CvRequest, options?: { timeoutMs?: number }): Promise<CvResult> {
		return new Promise<CvResult>((resolve, reject) => {
			const requestId = crypto.randomUUID();
			const message = messageBuilder(requestId);

			const timer = globalThis.setTimeout(() => {
				this.takePendingRequest(requestId)?.reject(new Error('Request timed out'));
			}, options?.timeoutMs ?? 50_000);

			this.pending.set(requestId, {
				resolve,
				reject,
				timer
			});

			try {
				if (!this.send(message)) {
					this.takePendingRequest(requestId)?.reject(new Error('WebSocket is not connected'));
				}
			} catch (error) {
				this.takePendingRequest(requestId);
				reject(error);
			}
		});
	}

	/**
	 * Handles incoming messages from the server.
	 * @param message - The incoming ServerToClient message
	 */
	private handleIncoming(message: ServerToClient): void {
		this.emit(message);

		if (message.type !== Z21ServerMessageName.CV_RESULT && message.type !== Z21ServerMessageName.CV_NACK) {
			return;
		}

		const pending = this.takePendingRequest(message.payload.requestId);

		if (!pending) {
			return;
		}

		if (message.type === Z21ServerMessageName.CV_RESULT) {
			pending.resolve(message);
		} else {
			pending.reject(new Error(message.payload.error));
		}
	}

	/**
	 * Removes a pending request and clears its timeout.
	 *
	 * @param requestId - Identifier of the pending request.
	 * @returns The removed request or undefined if no request exists.
	 */
	private takePendingRequest(requestId: string): PendingRequest | undefined {
		const pending = this.pending.get(requestId);

		if (!pending) {
			return undefined;
		}

		this.pending.delete(requestId);
		globalThis.clearTimeout(pending.timer);

		return pending;
	}

	private rejectPendingRequests(error: Error): void {
		for (const requestId of this.pending.keys()) {
			this.takePendingRequest(requestId)?.reject(error);
		}
	}

	private handleMessage(event: MessageEvent): void {
		let parsed: unknown;

		try {
			parsed = JSON.parse(event.data);
		} catch {
			this.logger.warn('ws.message.rejected', {
				reason: 'invalid json'
			});

			return;
		}

		if (!MessageValidator.isServerToClientMessage(parsed)) {
			this.logger.warn('ws.message.rejected', {
				reason: 'invalid server message'
			});

			return;
		}

		this.messages.update((messages) => [...messages, parsed]);

		this.handleIncoming(parsed);
	}
}
