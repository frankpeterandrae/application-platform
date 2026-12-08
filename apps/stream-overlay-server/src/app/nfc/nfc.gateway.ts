/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import {
	NfcEvent,
	type NfcLearningError,
	type NfcLearningErrorCode,
	type NfcStatus,
	type NfcTagDetection
} from '@application-platform/paint-protocol';
import { Logger, OnModuleDestroy } from '@nestjs/common';
import {
	ConnectedSocket,
	MessageBody,
	OnGatewayConnection,
	OnGatewayDisconnect,
	OnGatewayInit,
	SubscribeMessage,
	WebSocketGateway,
	WebSocketServer
} from '@nestjs/websockets';
import { skip, Subscription } from 'rxjs';
import { WebSocket, WebSocketServer as WsServer } from 'ws';

import { PaintNfcTagChangesService } from '../paint/paint-nfc-tag-changes.service';

import { NfcLearningService } from './nfc-learning.service';
import { NfcService } from './nfc.service';

interface WebSocketMessage<T> {
	event: string;
	data: T;
}

/**
 * WebSocket gateway for NFC reader status and tag events.
 */
@WebSocketGateway({
	path: '/ws'
})
export class NfcGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
	private readonly logger = new Logger(NfcGateway.name);

	private subscription: Subscription | undefined;

	@WebSocketServer()
	private readonly server!: WsServer;

	constructor(
		private readonly nfcService: NfcService,
		private readonly paintNfcTagChangesService: PaintNfcTagChangesService,
		private readonly nfcLearningService: NfcLearningService
	) {}

	/**
	 * Subscribes to NFC events after gateway initialization.
	 */
	public afterInit(): void {
		this.subscription?.unsubscribe();

		const subscription = new Subscription();

		subscription.add(
			this.nfcService.status$.pipe(skip(1)).subscribe((status) => {
				this.broadcast({
					event: NfcEvent.StatusChanged,
					data: status
				});
			})
		);

		subscription.add(
			this.nfcService.tagDetected$.subscribe((uid) => {
				const detection: NfcTagDetection = { uid };

				this.broadcast({
					event: NfcEvent.TagDetected,
					data: detection
				});

				const learningDetection = this.nfcLearningService.createDetection(uid);

				const owner = this.nfcLearningService.owner;

				if (learningDetection && owner) {
					this.send(owner, {
						event: NfcEvent.LearningTagDetected,
						data: learningDetection
					});
				}
			})
		);

		subscription.add(
			this.nfcLearningService.changed$.subscribe(() => {
				this.broadcastLearningState();
			})
		);

		subscription.add(
			this.paintNfcTagChangesService.changed$.subscribe(() => {
				this.broadcast({
					event: NfcEvent.TagsChanged,
					data: null
				});
			})
		);

		this.subscription = subscription;
	}

	/**
	 * Releases all NFC event subscriptions.
	 */
	public onModuleDestroy(): void {
		this.subscription?.unsubscribe();
		this.subscription = undefined;
	}

	/**
	 * Sends the initial NFC status to a newly connected client.
	 *
	 * @param client The connected WebSocket client.
	 */
	public handleConnection(client: WebSocket): void {
		this.handleGetStatus(client);
		this.handleGetLearningState(client);
	}

	/**
	 * Releases an NFC learning session owned by
	 * a disconnected client.
	 *
	 * @param client The disconnected WebSocket client.
	 */
	public handleDisconnect(client: WebSocket): void {
		this.nfcLearningService.release(client);
	}

	/**
	 * Returns the current NFC reader status to the requesting client.
	 *
	 * @param client The WebSocket client requesting the status.
	 */
	@SubscribeMessage(NfcEvent.GetStatus)
	public handleGetStatus(@ConnectedSocket() client: WebSocket): void {
		const status: NfcStatus = this.nfcService.getStatus();

		this.send(client, {
			event: NfcEvent.StatusChanged,
			data: status
		});
	}

	/**
	 * Returns the current NFC learning state.
	 *
	 * @param client The requesting client.
	 */
	@SubscribeMessage(NfcEvent.LearningGet)
	public handleGetLearningState(@ConnectedSocket() client: WebSocket): void {
		this.send(client, {
			event: NfcEvent.LearningChanged,
			data: this.nfcLearningService.getState(client)
		});
	}

	/**
	 * Activates NFC learning or changes its target paint.
	 *
	 * @param client The requesting client.
	 * @param body The requested learning target.
	 */
	@SubscribeMessage(NfcEvent.LearningStart)
	public handleStartLearning(@ConnectedSocket() client: WebSocket, @MessageBody() body: unknown): void {
		const paintId = body !== null && typeof body === 'object' && 'paintId' in body ? body.paintId : undefined;

		const error = this.nfcLearningService.start(client, paintId);

		if (error) {
			this.sendLearningError(client, error);
		}

		this.handleGetLearningState(client);
	}

	/**
	 * Stops NFC learning when requested by its owner.
	 *
	 * @param client The requesting client.
	 */
	@SubscribeMessage(NfcEvent.LearningStop)
	public handleStopLearning(@ConnectedSocket() client: WebSocket): void {
		const error = this.nfcLearningService.stop(client);

		if (error) {
			this.sendLearningError(client, error);
		}

		this.handleGetLearningState(client);
	}

	private broadcastLearningState(): void {
		for (const client of this.server.clients) {
			this.handleGetLearningState(client);
		}
	}

	private sendLearningError(client: WebSocket, code: NfcLearningErrorCode): void {
		const error: NfcLearningError = { code };

		this.send(client, {
			event: NfcEvent.LearningError,
			data: error
		});
	}

	private broadcast<T>(message: WebSocketMessage<T>): void {
		const payload = JSON.stringify(message);

		for (const client of this.server.clients) {
			this.sendPayload(client, payload);
		}
	}

	private send<T>(client: WebSocket, message: WebSocketMessage<T>): void {
		this.sendPayload(client, JSON.stringify(message));
	}

	private sendPayload(client: WebSocket, payload: string): void {
		if (client.readyState !== WebSocket.OPEN) {
			return;
		}

		try {
			client.send(payload);
		} catch (error) {
			this.logger.error('Failed to send NFC WebSocket message.', error);
		}
	}
}
