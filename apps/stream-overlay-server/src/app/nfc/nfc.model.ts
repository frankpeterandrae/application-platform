/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export type NfcReaderState = 'disabled' | 'disconnected' | 'connected' | 'error';

export interface NfcStatus {
	state: NfcReaderState;
	readerName: string | null;
	activeUid: string | null;
	lastUid: string | null;
	error: string | null;
}

export type NfcReaderEvent =
	| { type: 'connected'; readerName: string }
	| { type: 'disconnected'; readerName: string }
	| { type: 'card'; readerName: string; uid: string }
	| { type: 'card.removed'; readerName: string }
	| { type: 'error'; readerName: string | null; error: Error };
