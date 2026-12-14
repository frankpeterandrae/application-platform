/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Module } from '@nestjs/common';

import { ConnectionGateway } from './connection.gateway';
import { NfcModule } from './nfc/nfc.module';
import { PaintModule } from './paint/paint.module';
import { StreamStateService } from './stream/stream-state.service';
import { StreamGateway } from './stream/stream.gateway';
import { TwitchModule } from './twitch/twitch.module';

/**
 * Root module for the stream overlay server.
 */
@Module({
	imports: [PaintModule, TwitchModule, NfcModule],
	controllers: [],
	providers: [ConnectionGateway, StreamGateway, StreamStateService]
})
export class AppModule {}
