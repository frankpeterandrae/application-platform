/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { createRequire } from 'node:module';

import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';

import { NfcReader } from './nfc-reader';
import { NfcConfig } from './nfc.config';
import { NfcReaderEvent } from './nfc.model';

interface PscsCard {
	uid?: string;
	type: string;
}

interface PscsReader {
	reader: {
		name: string;
	};

	on(event: 'card' | 'card.off', callback: (card: PscsCard) => void): void;
	on(event: 'error', callback: (err: Error) => void): void;
	on(event: 'end', callback: () => void): void;
}

interface PscsInstance {
	on(event: 'reader', callback: (reader: PscsReader) => void): void;
	on(event: 'error', callback: (err: Error) => void): void;
	close(): void;
}

interface PcscModule {
	NFC: new () => PscsInstance;
}

/**
 * Connects to NFC readers through the system PC/SC interface.
 */
@Injectable()
export class NfcPcscReader implements NfcReader {
	private readonly events = new Subject<NfcReaderEvent>();

	private instance: PscsInstance | undefined;
	private activeReader: PscsReader | undefined;

	public readonly events$ = this.events.asObservable();

	constructor(private readonly config: NfcConfig) {}

	/**
	 * Intializes the native PC/SC.
	 */
	public start(): void {
		if (this.instance) {
			return;
		}

		try {
			const require = createRequire(__filename);
			const { NFC } = require('nfc-pcsc') as PcscModule;

			const instance = new NFC();
			this.instance = instance;

			instance.on('reader', (reader: PscsReader) => {
				if (this.instance === instance) {
					this.registerReader(reader);
				}
			});

			instance.on('error', (error: Error) => {
				if (this.instance === instance) {
					this.events.next({
						type: 'error',
						readerName: this.activeReader?.reader.name || null,
						error
					});
				}
			});
		} catch (error) {
			this.stop();

			this.events.next({
				type: 'error',
				readerName: null,
				error: error instanceof Error ? error : new Error(String(error))
			});
		}
	}

	/**
	 * Releases the native PC/SC resources.
	 */
	public stop(): void {
		const instance = this.instance;
		this.instance = undefined;
		this.activeReader = undefined;
		try {
			instance?.close();
		} catch (error) {
			this.events.next({
				type: 'error',
				readerName: null,
				error: error instanceof Error ? error : new Error(String(error))
			});
		}
	}

	private registerReader(reader: PscsReader): void {
		const readerName = reader.reader.name;

		// Always consume reader errors, including ignored SAM readers.

		reader.on('error', (error: Error) => {
			if (this.activeReader === reader) {
				this.events.next({
					type: 'error',
					readerName,
					error
				});
			}
		});

		if (
			this.activeReader ||
			!readerName.toLocaleLowerCase().includes(this.config.readerName.toLocaleLowerCase()) ||
			/\bSAM\b/i.test(readerName)
		) {
			return;
		}

		this.activeReader = reader;

		reader.on('card', (card: PscsCard) => {
			if (this.activeReader !== reader || !card.uid) {
				return;
			}

			this.events.next({
				type: 'card',
				readerName,
				uid: card.uid
			});
		});

		reader.on('card.off', () => {
			if (this.activeReader !== reader) {
				return;
			}

			this.events.next({
				type: 'card.removed',
				readerName
			});
		});

		reader.on('end', () => {
			if (this.activeReader !== reader) {
				return;
			}

			this.activeReader = undefined;

			this.events.next({
				type: 'disconnected',
				readerName
			});
		});

		this.events.next({
			type: 'connected',
			readerName
		});
	}
}
