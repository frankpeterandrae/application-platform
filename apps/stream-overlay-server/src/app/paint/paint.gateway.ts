/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint } from '@application-platform/paint';
import { PaintEvent } from '@application-platform/paint-protocol';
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
import { Subscription } from 'rxjs';
import { WebSocket, WebSocketServer as WsServer } from 'ws';

import { PaintSelectionService } from './paint-selection.service';

interface WebSocketMessage<T> {
	event: string;
	data: T;
}

/**
 * WebSocket gateway for handling paint-related events.
 */
@WebSocketGateway({
	path: '/ws'
})
export class PaintGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
	private readonly logger = new Logger(PaintGateway.name);

	private subscription: Subscription | undefined;

	@WebSocketServer()
	private readonly server!: WsServer;

	constructor(private readonly paintSelectionService: PaintSelectionService) {}

	/**
	 * Subscribes to paint selection changes after gateway initialization.
	 */
	public afterInit(): void {
		this.subscription?.unsubscribe();

		this.subscription = this.paintSelectionService.paintChanged$.subscribe((paint) => {
			this.broadcast({
				event: PaintEvent.Changed,
				data: paint
			});
		});
	}

	/**
	 * Releases the paint selection subscription.
	 */
	public onModuleDestroy(): void {
		this.subscription?.unsubscribe();
		this.subscription = undefined;
	}

	/**
	 * Handles a newly connected WebSocket client.
	 *
	 * @param client The connected WebSocket client.
	 */
	public handleConnection(client: WebSocket): void {
		this.logger.log('Client connected to PaintGateway');

		this.handleGetCurrent(client);
	}

	/**
	 * Handles the disconnection of a WebSocket client.
	 */
	public handleDisconnect(): void {
		this.logger.log('Client disconnected from PaintGateway');
	}

	/**
	 * Handles a paint selection received from a WebSocket client.
	 *
	 * @param paint The selected paint.
	 */
	@SubscribeMessage(PaintEvent.Select)
	public handlePaintSelect(@MessageBody() paint: Paint): void {
		this.logger.debug(`Received paint selection: ${JSON.stringify(paint)}`);

		this.paintSelectionService.select(paint);
	}

	/**
	 * Handles a request to clear the current paint selection.
	 */
	@SubscribeMessage(PaintEvent.Clear)
	public handleClearPaint(): void {
		this.paintSelectionService.clear();
	}

	/**
	 * Sends the current paint to the requesting WebSocket client.
	 *
	 * @param client The WebSocket client requesting the current paint.
	 */
	@SubscribeMessage(PaintEvent.GetCurrent)
	public handleGetCurrent(@ConnectedSocket() client: WebSocket): void {
		const currentPaint = this.paintSelectionService.getCurrentPaint();

		if (!currentPaint) {
			return;
		}

		client.send(
			JSON.stringify({
				event: PaintEvent.Changed,
				data: currentPaint
			})
		);
	}

	/**
	 * Broadcasts a WebSocket message to all connected clients.
	 *
	 * @param message The message to broadcast.
	 * @template T The type of the message payload.
	 */
	private broadcast<T>(message: WebSocketMessage<T>): void {
		const payload = JSON.stringify(message);

		for (const client of this.server.clients) {
			if (client.readyState !== WebSocket.OPEN) {
				continue;
			}

			try {
				client.send(payload);
			} catch (error) {
				this.logger.error('Failed to broadcast paint change.', error);
			}
		}
	}
}
