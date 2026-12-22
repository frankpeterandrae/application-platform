/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { StreamStateService, WebSocketService } from '@application-platform/stream-overlay-data-access';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';

/**
 * The header component for the stream overlay.
 *
 * This component displays the header of the stream overlay, providing a clear
 * and visually appealing header for the overlay interface.
 */
@Component({
	selector: 'stream-overlay-header',
	standalone: true,
	providers: [provideTranslocoScope(Scopes.STREAM_OVERLAY), StreamStateService, WebSocketService],
	templateUrl: './header.component.html',
	styleUrl: './header.component.scss'
})
export class HeaderComponent {
	protected readonly logoLabel = translateSignal(i18nTextModules['stream-overlay'].Header.Logo);

	private readonly streamStateService = inject(StreamStateService);

	protected readonly title = this.streamStateService.title;
	protected readonly subtitle = this.streamStateService.subtitle;
	protected readonly liveTitle = translateSignal(i18nTextModules['stream-overlay'].Header.Live, { title: this.title });
}
