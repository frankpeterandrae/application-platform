/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
import { LOGGER_SOURCE, Scopes } from '@application-platform/shared-angular';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';

/**
 * Displays the application footer.
 */
@Component({
	selector: 'theme-footer',
	styleUrls: ['./footer.component.scss'],
	templateUrl: './footer.component.html',
	host: {
		class: 'fpa-block fpa-flex-shrink-0'
	},
	providers: [{ provide: LOGGER_SOURCE, useValue: 'FooterComponent' }, provideTranslocoScope(Scopes.THEME)]
})
export class FooterComponent {
	public readonly buildVersion = input<string | undefined>();
	protected readonly version = translateSignal(i18nTextModules['shared-ui-theme'].Footer.lbl.Version, {
		version: this.buildVersion
	});
	protected readonly copyrightYear = new Date().getFullYear();
}
