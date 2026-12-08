/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { createRequire } from 'node:module';

interface NfcCard {
	uid: string;
	type: string;
}

interface NfcReader {
	reader: {
		name: string;
	};
	on(event: 'card' | 'card.off', listener: (card: NfcCard) => void): void;
	on(event: 'error', listener: (error: Error) => void): void;
	on(event: 'end', listener: () => void): void;
}

interface NfcInstance {
	on(event: 'reader', listener: (reader: NfcReader) => void): void;
	on(event: 'error', listener: (error: Error) => void): void;
}

interface NfcConstructor {
	new (): NfcInstance;
}

const require = createRequire(import.meta.url);
const { NFC } = require('nfc-pcsc') as { NFC: NfcConstructor };

const nfc = new NFC();

function normalizeUid(uid: string): string {
	return uid.replaceAll(/[^a-fA-F0-9]/g, '').toUpperCase();
}

console.log('Waiting for NFC card...');

nfc.on('reader', (reader: NfcReader) => {
	const name = reader.reader.name;

	console.log(`Reader ${name} detected.`);

	let activeUid: string | undefined;

	reader.on('card', (card: NfcCard) => {
		if (!card.uid) {
			console.warn('Card UID is undefined.', card.type);
			return;
		}

		const uid = normalizeUid(card.uid);

		if (uid === activeUid) {
			return;
		}

		activeUid = uid;
		console.log(`Card detected: ${uid} (${card.type})`);
	});

	reader.on('card.off', (card: NfcCard) => {
		if (!card.uid || normalizeUid(card.uid) === activeUid) {
			activeUid = undefined;
		}

		console.log(`Card removed: `);
	});

	reader.on('error', (err: Error) => {
		console.error(`Error occurred on reader ${name}:`, err);
	});

	reader.on('end', () => {
		activeUid = undefined;
		console.log(`Reader ${name} disconnected.`);
	});
});

nfc.on('error', (err: Error) => {
	console.error('NFC error:', err);
});
