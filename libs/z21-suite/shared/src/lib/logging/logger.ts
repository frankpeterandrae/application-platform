/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const LEVEL_ORDER: Record<LogLevel, number> = {
	debug: 10,
	info: 20,
	warn: 30,
	error: 40,
	silent: 99
};

export interface Logger {
	debug(msg: string, meta?: Record<string, unknown>): void;
	info(msg: string, meta?: Record<string, unknown>): void;
	warn(msg: string, meta?: Record<string, unknown>): void;
	error(msg: string, meta?: Record<string, unknown>): void;
	child(ctx: Record<string, unknown>): Logger;
}

type LoggerOptions = {
	level: LogLevel;
	pretty?: boolean;
	context?: Record<string, unknown>;
};

/** Console logger with a minimum severity and inheritable context. */
export class ConsoleLogger implements Logger {
	private readonly level: LogLevel;
	private readonly pretty: boolean;
	private readonly context: Record<string, unknown>;

	constructor(opts: LoggerOptions) {
		this.level = opts.level;
		this.pretty = opts.pretty ?? false;
		this.context = opts.context ?? {};
	}

	public readonly debug = (msg: string, meta?: Record<string, unknown>): void => this.emit('debug', msg, meta);
	public readonly info = (msg: string, meta?: Record<string, unknown>): void => this.emit('info', msg, meta);
	public readonly warn = (msg: string, meta?: Record<string, unknown>): void => this.emit('warn', msg, meta);
	public readonly error = (msg: string, meta?: Record<string, unknown>): void => this.emit('error', msg, meta);

	/** Creates a logger with additional context, preserving the parent settings. */
	public readonly child = (ctx: Record<string, unknown>): Logger =>
		new ConsoleLogger({
			level: this.level,
			pretty: this.pretty,
			context: { ...this.context, ...ctx }
		});

	/**
	 * Emits a log message at the specified level.
	 * @param lvl - Log level
	 * @param msg - Log message
	 * @param meta - Additional metadata
	 */
	private emit(lvl: LogLevel, msg: string, meta?: Record<string, unknown>): void {
		if (LEVEL_ORDER[lvl] < LEVEL_ORDER[this.level]) {
			return;
		}

		const entry = {
			ts: new Date().toISOString(),
			level: lvl,
			msg,
			...this.context,
			...meta
		};

		if (this.pretty) {
			// eslint-disable-next-line no-console
			console.log(`${entry.ts} ${lvl.toUpperCase()} ${msg}`, Object.keys(entry).length > 3 ? entry : '');
		} else {
			// eslint-disable-next-line no-console
			console.log(JSON.stringify(entry));
		}
	}
}
