/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { BaseComponent, LOGGER_SOURCE, Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../i18n/i18n';

/** Displays the homepage hero content. */
@Component({
	selector: 'homepage-feature-intro',
	templateUrl: './home-intro.component.html',
	styleUrl: './home-intro.component.scss',

	providers: [{ provide: LOGGER_SOURCE, useValue: 'HomeIntroComponent' }, provideTranslocoScope(Scopes.HOMEPAGE_FEATURE)]
})
export class HomeIntroComponent extends BaseComponent {
	protected readonly titleLabel = translateSignal(i18nTextModules['homepage-feature'].HomeIntroComponent.lbl.Title);
	protected readonly paragraph2Label = translateSignal(i18nTextModules['homepage-feature'].HomeIntroComponent.lbl.Paragraph2);
	protected readonly paragraph3Label = translateSignal(i18nTextModules['homepage-feature'].HomeIntroComponent.lbl.Paragraph3);
	protected readonly quoteLabel = translateSignal(i18nTextModules['homepage-feature'].HomeIntroComponent.lbl.Quote);
	protected readonly reworkHintLabel = translateSignal(i18nTextModules['homepage-feature'].HomeIntroComponent.lbl.ReworkHint);
	protected readonly contactLabel = translateSignal(i18nTextModules['homepage-feature'].HomeIntroComponent.lbl.Contact);

	protected readonly paragraph = translateSignal(i18nTextModules['homepage-feature'].HomeIntroComponent.lbl.Paragraph1);
}
