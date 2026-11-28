/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CardComponent } from '@application-platform/shared/ui-theme';
import { WebSocketService } from '@application-platform/stream-overlay-data-access';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';
import { translationScope } from '../i18n/translation-scope';

/**
 * Displays the stream overlay dashboard.
 *
 * The component exposes the current WebSocket connection state to the
 * template.
 */
@Component({
	selector: 'stream-dashboard-root',
	providers: [provideTranslocoScope(translationScope)],
	imports: [TranslocoPipe, RouterLink, CardComponent],
	standalone: true,
	templateUrl: './dashboard.component.html',
	styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
	protected readonly texts = i18nTextModules['stream-overlay-dashboard'];

	private readonly webSocketService = inject(WebSocketService);

	protected readonly connected = this.webSocketService.connected;
}
