/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { computed, inject, Injectable } from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { ThemeColorDefinition } from '@application-platform/shared-ui-theme';
import { NfcService } from '@application-platform/stream-overlay-data-access';
import { translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';

/**
 * Maps the NFC reader status to its visual representation.
 */
@Injectable({
	providedIn: 'root'
})
export class NfcStatusIndicatorService {
	private readonly nfcService = inject(NfcService);

	private readonly connectedLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].NfcStatus.lbl.Connected,
		undefined,
		Scopes.STREAM_DASHBOARD
	);
	private readonly disconnectedLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].NfcStatus.lbl.Disconnected,
		undefined,
		Scopes.STREAM_DASHBOARD
	);
	private readonly disabledLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].NfcStatus.lbl.Disabled,
		undefined,
		Scopes.STREAM_DASHBOARD
	);
	private readonly errorLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].NfcStatus.lbl.Error,
		undefined,
		Scopes.STREAM_DASHBOARD
	);
	private readonly unavailableLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].NfcStatus.lbl.Unavailable,
		undefined,
		Scopes.STREAM_DASHBOARD
	);

	public readonly active = computed(() => {
		const state = this.nfcService.state();

		return state !== null && state !== 'disabled';
	});

	public readonly color = computed(() => {
		switch (this.nfcService.state()) {
			case 'connected':
				return ThemeColorDefinition.SUCCESS;
			case 'disconnected':
				return ThemeColorDefinition.DANGER;
			case 'error':
				return ThemeColorDefinition.WARNING;
			case 'disabled':
			case null:
				return ThemeColorDefinition.DISABLED;
		}
	});

	public readonly label = computed(() => {
		switch (this.nfcService.state()) {
			case 'connected':
				return this.connectedLabel();
			case 'disconnected':
				return this.disconnectedLabel();
			case 'disabled':
				return this.disabledLabel();
			case 'error':
				return this.errorLabel();
			case null:
				return this.unavailableLabel();
		}
	});
}
