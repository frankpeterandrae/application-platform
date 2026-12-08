/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Module } from '@nestjs/common';

import { PaintDataModule } from './paint-data.module';
import { PaintSelectionService } from './paint-selection.service';
import { PaintStateService } from './paint-state.service';
import { PaintGateway } from './paint.gateway';

/**
 * Provides paint selection and WebSocket integration.
 */
@Module({
	imports: [PaintDataModule],
	providers: [PaintGateway, PaintStateService, PaintSelectionService],
	exports: [PaintSelectionService, PaintDataModule]
})
export class PaintModule {}
