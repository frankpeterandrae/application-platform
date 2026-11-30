/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { LOGGER_SOURCE, Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';

/**
 * Displays the application footer.
 */
@Component({
	selector: 'theme-footer',
	templateUrl: './footer.component.html',
	providers: [{ provide: LOGGER_SOURCE, useValue: 'FooterComponent' }, provideTranslocoScope(Scopes.THEME)]
})
export class FooterComponent {
	protected readonly copyrightLabel = translateSignal(i18nTextModules['shared-ui-theme'].FooterComponent.lbl.Copyright);

	public readonly i18nTextModules = i18nTextModules['shared-ui-theme'];
}
