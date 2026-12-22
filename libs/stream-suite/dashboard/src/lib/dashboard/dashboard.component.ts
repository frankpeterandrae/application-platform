/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Scopes } from '@application-platform/shared-angular';
import { CardComponent } from '@application-platform/shared-ui-theme';
import { WebSocketService } from '@application-platform/stream-suite-data-access';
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
	imports: [RouterLink, CardComponent],
	standalone: true,
	templateUrl: './dashboard.component.html',
	styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
	private readonly texts = i18nTextModules['stream-suite-dashboard'].Dashboard;

	protected readonly titleLabel = translateSignal(this.texts.lbl.Title);
	protected readonly introLabel = translateSignal(this.texts.lbl.Intro);
	protected readonly paintSelectionLabel = translateSignal(this.texts.lbl.PaintSelection);
	protected readonly choosePaintLabel = translateSignal(this.texts.lbl.ChoosePaint);
	protected readonly paintEditorLabel = translateSignal(this.texts.lbl.PaintEditor);
	protected readonly editCatalogLabel = translateSignal(this.texts.lbl.EditCatalog);
	protected readonly streamInfoLabel = translateSignal(this.texts.lbl.StreamInfo);
	protected readonly editStreamInfoLabel = translateSignal(this.texts.lbl.EditStreamInfo);
	protected readonly configurationLabel = translateSignal(this.texts.lbl.Configuration);
	protected readonly setupTwitchLabel = translateSignal(this.texts.lbl.SetupTwitch);
	protected readonly offlineLabel = translateSignal(this.texts.lbl.Offline);
	protected readonly synchronizingLabel = translateSignal(this.texts.lbl.Synchronizing);

	private readonly webSocketService = inject(WebSocketService);

	protected readonly ready = this.webSocketService.ready;
	protected readonly connected = this.webSocketService.connected;
}
