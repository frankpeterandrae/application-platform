/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'stopped';

interface Events {
	open: unknown;
	close: { code: number };
	message: { data: unknown };
	error: unknown;
}

/** Common EventTarget subset implemented by browsers and Node ws. */
export interface Socket {
	readonly readyState: number;
	addEventListener<K extends keyof Events>(type: K, listener: (event: Events[K]) => void): void;
	removeEventListener<K extends keyof Events>(type: K, listener: (event: Events[K]) => void): void;
	send(data: string): void;
	close(): void;
}

interface Options {
	create: (url: string) => Socket;
	state: (state: ConnectionState) => void;
	message: (data: string) => void;
	retry: (code: number, previouslyConnected: boolean) => boolean;
	idleTimeout?: number;
}

/** Owns one connection. Messages are never queued across sessions. */
export class WebSocketClient {
	private socket?: Socket;
	private detach?: () => void;
	private timer?: ReturnType<typeof setTimeout>;
	private attempts = 0;
	private established = false;
	private state: ConnectionState = 'disconnected';

	constructor(
		private readonly url: string,
		private readonly options: Options
	) {}

	/** Start the connection on demand. */
	public start(): void {
		if (this.socket || this.state === 'reconnecting') return;
		this.established = false;
		this.attempts = 0;
		this.connect();
	}

	/** Cancel reconnect attempts and close the connection. */
	public stop(): void {
		const socket = this.socket;
		this.release();
		this.transition('stopped');
		socket?.close();
	}

	/** Send immediately if the connection is available. */
	public send(data: string): boolean {
		if (this.socket?.readyState !== 1) return false;
		try {
			this.socket.send(data);
			return true;
		} catch {
			this.socket.close();
			return false;
		}
	}

	private transition(state: ConnectionState): void {
		this.state = state;
		this.options.state(state);
	}

	private release(): void {
		clearTimeout(this.timer);
		this.detach?.();
		this.detach = undefined;
		this.socket = undefined;
	}

	private connect(): void {
		let socket: Socket;
		try {
			socket = this.options.create(this.url);
		} catch {
			this.schedule(1006);
			return;
		}
		this.socket = socket;
		const timeout = (): void => {
			if (this.socket === socket) socket.close();
		};
		const watch = (): void => {
			clearTimeout(this.timer);
			if (this.options.idleTimeout) this.timer = setTimeout(timeout, this.options.idleTimeout);
		};
		const open = (): void => {
			if (this.socket !== socket || this.state === 'connected') return;
			this.established = true;
			this.attempts = 0;
			watch();
			this.transition('connected');
		};
		const message = ({ data }: Events['message']): void => {
			if (this.socket !== socket || typeof data !== 'string') return;
			watch();
			this.options.message(data);
		};
		const close = ({ code }: Events['close']): void => {
			if (this.socket !== socket) return;
			this.release();
			this.schedule(code);
		};
		socket.addEventListener('open', open);
		socket.addEventListener('message', message);
		socket.addEventListener('close', close);
		socket.addEventListener('error', timeout);
		this.detach = (): void => {
			socket.removeEventListener('open', open);
			socket.removeEventListener('message', message);
			socket.removeEventListener('close', close);
			socket.removeEventListener('error', timeout);
		};
		this.timer = setTimeout(timeout, 10000);
		this.transition(this.established ? 'reconnecting' : 'connecting');
	}

	private schedule(code: number): void {
		if (!this.options.retry(code, this.established)) {
			this.transition('disconnected');
			return;
		}
		const delay = Math.min(30000, 1000 * 2 ** Math.min(6, this.attempts++) * (0.8 + Math.random() * 0.4));
		this.timer = setTimeout(() => this.connect(), delay);
		this.transition('reconnecting');
	}
}
