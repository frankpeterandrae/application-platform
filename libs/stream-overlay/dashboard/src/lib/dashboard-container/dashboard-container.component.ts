/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import {
	FooterComponent,
	MenuItem,
	SidebarComponent,
	StatusIndicatorComponent,
	ThemeModeSelectComponent
} from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';
import { NfcStatusIndicatorService } from '../services/nfc-status-indicator.service';

/**
 * Provides the shared dashboard layout and sidebar navigation.
 */
@Component({
	selector: 'stream-dashboard-container',
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [SidebarComponent, ThemeModeSelectComponent, FooterComponent, StatusIndicatorComponent],
	templateUrl: './dashboard-container.component.html'
})
export class DashboardContainerComponent {
	private readonly paintSelectionLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.PaintSelection);
	private readonly paintEditorLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.PaintEditor);
	private readonly streamInfoMenuLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.StreamInfoMenu);
	private readonly configMenuLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Dashboard.lbl.ConfigMenu);

	protected readonly nfcStatus = inject(NfcStatusIndicatorService);

	/**
	 * Returns the menu items displayed in the dashboard sidebar.
	 *
	 * @returns The dashboard navigation items.
	 */
	public get menuItems(): MenuItem[] {
		return [
			{
				id: 'button',
				label: this.paintSelectionLabel(),
				route: '../paints'
			},
			{
				id: 'paint-editor',
				label: this.paintEditorLabel(),
				route: '../paint-editor'
			},
			{
				id: 'stream-info',
				label: this.streamInfoMenuLabel(),
				route: '../stream-info'
			},
			{
				id: 'stream-config',
				label: this.configMenuLabel(),
				route: '../config'
			}
		];
	}
}
