/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Controller, Get } from '@nestjs/common';

import { NfcStatus } from './nfc.model';
import { NfcService } from './nfc.service';

/**
 * Provides configuration for NFC integration.
 */
@Controller('api/nfc')
export class NfcController {
	constructor(private readonly nfcService: NfcService) {}

	/**
	 * Returns the current NFC reader status.
	 * @returns The NFC reader status.
	 */
	@Get('status')
	public getStatus(): NfcStatus {
		return this.nfcService.getStatus();
	}
}
