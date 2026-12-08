/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export type NfcReaderState = 'disabled' | 'disconnected' | 'connected' | 'error';

/**
 * Represents the current NFC reader status.
 */
export interface NfcStatus {
	readonly state: NfcReaderState;
	readonly readerName: string | null;
	readonly activeUid: string | null;
	readonly lastUid: string | null;
	readonly error: string | null;
}

/**
 * Represents a newly detected NFC tag.
 */
export interface NfcTagDetection {
	readonly uid: string;
}
