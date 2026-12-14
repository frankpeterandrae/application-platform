/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { BeforeApplicationShutdown } from '@nestjs/common';
import { OnGatewayInit, WebSocketGateway } from '@nestjs/websockets';
import { WebSocket, WebSocketServer } from 'ws';

/** One heartbeat for the shared /ws endpoint, including idle clients. */
@WebSocketGateway({ path: '/ws' })
export class ConnectionGateway implements OnGatewayInit, BeforeApplicationShutdown {
	private server?: WebSocketServer;
	private timer?: ReturnType<typeof setInterval>;
	private readonly pending = new WeakSet<WebSocket>();

	/** Monitor all sockets on the shared server. */
	public afterInit(server: WebSocketServer): void {
		this.server = server;
		clearInterval(this.timer);
		this.timer = setInterval(() => {
			for (const socket of server.clients) {
				if (socket.readyState !== WebSocket.OPEN) continue;
				if (this.pending.has(socket)) {
					socket.terminate();
					continue;
				}
				this.pending.add(socket);
				socket.once('pong', () => this.pending.delete(socket));
				socket.ping();
				// Browser code cannot observe native ping frames. Keep its idle watchdog alive.
				socket.send(JSON.stringify({ event: 'heartbeat' }));
			}
		}, 15000);
		this.timer.unref();
	}

	/** Announce an orderly shutdown before Nest disposes the adapter. */
	public beforeApplicationShutdown(): void {
		clearInterval(this.timer);
		if (!this.server) return;
		for (const socket of this.server.clients) {
			if (socket.readyState === WebSocket.OPEN) socket.close(1001, 'Server shutdown');
		}
	}
}
