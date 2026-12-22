/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export type NfcReaderEvent =
	| { type: 'connected'; readerName: string }
	| { type: 'disconnected'; readerName: string }
	| { type: 'card'; readerName: string; uid: string }
	| { type: 'card.removed'; readerName: string }
	| {
			type: 'error';
			readerName: string | null;
			error: Error;
	  };
