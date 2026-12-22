/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Injectable } from '@nestjs/common';

/**
 * Provides configuration for NFC integration.
 */
@Injectable()
export class NfcConfig {
	public readonly enabled = process.env['NFC_ENABLED']?.trim().toLocaleLowerCase() === 'true';
	public readonly readerName = process.env['NFC_READER_NAME']?.trim() || 'PICC';
}
