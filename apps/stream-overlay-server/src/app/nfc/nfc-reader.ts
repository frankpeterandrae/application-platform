/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Observable } from 'rxjs';

import type { NfcReaderEvent } from './nfc.model';

/**
 * Abstract interface for an NFC reader implementation.
 */
export abstract class NfcReader {
	public abstract readonly events$: Observable<NfcReaderEvent>;
	public abstract start(): void;
	public abstract stop(): void;
}
