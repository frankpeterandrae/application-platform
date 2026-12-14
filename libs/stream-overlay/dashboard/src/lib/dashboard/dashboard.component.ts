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
	protected readonly titleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.Title);
	protected readonly introLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.Intro);
	protected readonly paintSelectionLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.PaintSelection);
	protected readonly choosePaintLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.ChoosePaint);
	protected readonly paintEditorLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.PaintEditor);
	protected readonly editCatalogLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.EditCatalog);
	protected readonly streamInfoLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.StreamInfo);
	protected readonly editStreamInfoLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.EditStreamInfo);
	protected readonly configurationLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.Configuration);
	protected readonly setupTwitchLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.SetupTwitch);
	protected readonly offlineLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.Offline);
	protected readonly synchronizingLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.Synchronizing);

	private readonly webSocketService = inject(WebSocketService);

	protected readonly ready = this.webSocketService.ready;
	protected readonly connected = this.webSocketService.connected;
}
