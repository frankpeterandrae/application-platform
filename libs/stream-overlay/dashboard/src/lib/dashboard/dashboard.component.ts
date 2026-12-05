/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CardComponent, ThemeModeSelectComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { WebSocketService } from '@application-platform/stream-overlay-data-access';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';

/**
 * Displays the stream overlay dashboard.
 *
 * The component exposes the current WebSocket connection state to the
 * template.
 */
@Component({
	selector: 'stream-dashboard-root',
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [RouterLink, CardComponent, ThemeModeSelectComponent],
	standalone: true,
	templateUrl: './dashboard.component.html',
	styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
	protected readonly introLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.Intro);
	protected readonly paintSelectionLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.PaintSelection);
	protected readonly choosePaintLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.ChoosePaint);
	protected readonly paintEditorLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.PaintEditor);
	protected readonly editCatalogLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.EditCatalog);
	protected readonly streamInfoLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.StreamInfo);
	protected readonly editStreamInfoLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.EditStreamInfo);
	protected readonly configurationLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.Configuration);
	protected readonly setupTwitchLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.SetupTwitch);

	private readonly webSocketService = inject(WebSocketService);

	protected readonly connected = this.webSocketService.connected;
}
