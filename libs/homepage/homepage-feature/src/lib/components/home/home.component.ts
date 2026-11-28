/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, effect, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { BaseComponent, LOGGER_SOURCE } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../i18n/i18n';
import { translationScope } from '../../i18n/translation-scope';
import { HomeIntroComponent } from '../home-intro/home-intro.component';

/** Renders the homepage and configures its metadata. */
@Component({
	selector: 'homepage-feature-home',
	imports: [HomeIntroComponent],
	providers: [{ provide: LOGGER_SOURCE, useValue: 'HomeComponent' }, provideTranslocoScope(translationScope)],
	templateUrl: './home.component.html'
})
export class HomeComponent extends BaseComponent {
	private readonly meta = inject(Meta);
	private readonly title = inject(Title);

	private readonly metaTitle = translateSignal(i18nTextModules['homepage-feature'].HomeComponent.meta.Title);
	private readonly metaDescription = translateSignal(i18nTextModules['homepage-feature'].HomeComponent.meta.Description);

	constructor() {
		super();
		effect(() => {
			this.title.setTitle(this.metaTitle());
			this.meta.updateTag({
				name: 'description',
				content: this.metaDescription()
			});
		});
	}
}
