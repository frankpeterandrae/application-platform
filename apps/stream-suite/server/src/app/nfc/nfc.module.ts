/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Module } from '@nestjs/common';

import { PaintModule } from '../paint/paint.module';

import { NfcLearningService } from './nfc-learning.service';
import { NfcPaintSelectionService } from './nfc-paint-selection.service';
import { NfcPcscReader } from './nfc-pcsc.reader';
import { NfcReader } from './nfc-reader';
import { NfcConfig } from './nfc.config';
import { NfcController } from './nfc.controller';
import { NfcGateway } from './nfc.gateway';
import { NfcService } from './nfc.service';

/**
 * Provides NFC reader integration.
 */
@Module({
	imports: [PaintModule],
	controllers: [NfcController],
	providers: [
		NfcConfig,
		NfcService,
		NfcLearningService,
		NfcPaintSelectionService,
		NfcGateway,
		{
			provide: NfcReader,
			useClass: NfcPcscReader
		}
	],
	exports: [NfcService]
})
export class NfcModule {}
