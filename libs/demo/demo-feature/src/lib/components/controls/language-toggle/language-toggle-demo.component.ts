/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { LanguageToggleComponent } from '@application-platform/shared/ui-theme';
import { TranslationPipe } from '@application-platform/shared-ui';

import { i18nTextModules } from '../../../i18n/i18n';
import { translationScope } from '../../../i18n/translation-scope';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/** Displays language toggle usage examples. */
@Component({
	selector: 'demo-language-toggle',
	imports: [TranslationPipe, LanguageToggleComponent, DemoThemeContainerComponent],
	templateUrl: './language-toggle-demo.component.html'
})
export class LanguageToggleDemoComponent {
	protected readonly exampleTexts = i18nTextModules['demo-feature'];
	protected readonly translationScope = translationScope;

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].LanguageToggle.lbl.Title,
		description: i18nTextModules['demo-feature'].LanguageToggle.lbl.Description,
		usage: '<theme-language-toggle></theme-language-toggle>',
		language: 'html'
	};
}
