/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, inject } from '@angular/core';
import { ScopedTranslationServiceInterface } from '@application-platform/interfaces';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { IconDefinition } from '../../../enums';
import { i18nTextModules } from '../../../i18n/i18n';

/**
 * Toggles the active application language.
 */
@Component({
	selector: 'theme-language-toggle',
	providers: [provideTranslocoScope(Scopes.THEME)],
	imports: [FastSvgComponent],
	templateUrl: './language-toggle.component.html'
})
export class LanguageToggleComponent {
	private readonly translationService = inject(ScopedTranslationServiceInterface);

	protected readonly IconDefinition = IconDefinition;

	public readonly language = this.translationService.currentLang;

	private readonly ariaLabelKey = computed(() =>
		this.language() === 'de'
			? i18nTextModules['shared-ui-theme'].LanguageToggleComponent.lbl.SwitchToEnglish
			: i18nTextModules['shared-ui-theme'].LanguageToggleComponent.lbl.SwitchToGerman
	);

	protected readonly ariaLabel = translateSignal(this.ariaLabelKey);

	protected toggleLanguage(): void {
		this.translationService.toggleLanguage();
	}
}
