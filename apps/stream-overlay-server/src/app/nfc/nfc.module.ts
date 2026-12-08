/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Module } from '@nestjs/common';

import { NfcPcscReader } from './nfc-pcsc.reader';
import { NfcReader } from './nfc-reader';
import { NfcConfig } from './nfc.config';
import { NfcController } from './nfc.controller';
import { NfcService } from './nfc.service';

/**
 * Provides NFC reader integration.
 */
@Module({
	controllers: [NfcController],
	providers: [
		NfcConfig,
		NfcService,
		{
			provide: NfcReader,
			useClass: NfcPcscReader
		}
	],
	exports: [NfcService]
})
export class NfcModule {}
