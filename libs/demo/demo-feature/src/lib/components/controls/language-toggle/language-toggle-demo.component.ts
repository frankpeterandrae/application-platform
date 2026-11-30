/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { LanguageToggleComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/** Displays language toggle usage examples. */
@Component({
	selector: 'demo-language-toggle',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [LanguageToggleComponent, DemoThemeContainerComponent],
	templateUrl: './language-toggle-demo.component.html'
})
export class LanguageToggleDemoComponent {
	protected readonly titleLabel = translateSignal(i18nTextModules['demo-feature'].Examples.LanguageToggleDemo.Title);
	protected readonly instructionsLabel = translateSignal(i18nTextModules['demo-feature'].Examples.LanguageToggleDemo.Instructions);
	protected readonly featuresLabel = translateSignal(i18nTextModules['demo-feature'].Examples.LanguageToggleDemo.Features);
	protected readonly languagesLabel = translateSignal(i18nTextModules['demo-feature'].Examples.LanguageToggleDemo.Languages);
	protected readonly flagLabel = translateSignal(i18nTextModules['demo-feature'].Examples.LanguageToggleDemo.Flag);
	protected readonly preferenceLabel = translateSignal(i18nTextModules['demo-feature'].Examples.LanguageToggleDemo.Preference);
	protected readonly updatesLabel = translateSignal(i18nTextModules['demo-feature'].Examples.LanguageToggleDemo.Updates);

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].LanguageToggle.lbl.Title,
		description: i18nTextModules['demo-feature'].LanguageToggle.lbl.Description,
		usage: '<theme-language-toggle></theme-language-toggle>',
		language: 'html'
	};
}
