/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { NfcEvent, type NfcStatus, type NfcTagDetection } from '@application-platform/paint-protocol';
import { Logger, OnModuleDestroy } from '@nestjs/common';
import {
	ConnectedSocket,
	OnGatewayConnection,
	OnGatewayInit,
	SubscribeMessage,
	WebSocketGateway,
	WebSocketServer
} from '@nestjs/websockets';
import { skip, Subscription } from 'rxjs';
import { WebSocket, WebSocketServer as WsServer } from 'ws';

import { PaintNfcTagChangesService } from '../paint/paint-nfc-tag-changes.service';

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
export class NfcGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
	private readonly logger = new Logger(NfcGateway.name);

	private subscription: Subscription | undefined;

	@WebSocketServer()
	private readonly server!: WsServer;

	constructor(
		private readonly nfcService: NfcService,
		private readonly paintNfcTagChangesService: PaintNfcTagChangesService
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
