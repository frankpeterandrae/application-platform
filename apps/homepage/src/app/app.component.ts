/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, inject, type OnInit } from '@angular/core';
import { Meta } from '@angular/platform-browser';
import { RouterLink, RouterOutlet } from '@angular/router';
import {
	FooterComponent,
	HeaderComponent,
	IconDefinition,
	LanguageToggleComponent,
	type MenuItem,
	NotificationContainerComponent,
	ThemeModeSelectComponent
} from '@application-platform/shared/ui-theme';
import { Logger } from '@application-platform/shared-ui';
import { translateSignal } from '@jsverse/transloco';

import { environment } from '../environments/environment';

import { i18nTextModules } from './i18n/i18n';

/** Builds the localized navigation and registers site-wide metadata. */
@Component({
	imports: [
		RouterLink,
		RouterOutlet,
		HeaderComponent,
		LanguageToggleComponent,
		ThemeModeSelectComponent,
		NotificationContainerComponent,
		FooterComponent
	],
	selector: 'fpa-root',
	templateUrl: './app.component.html',
	styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
	private readonly meta = inject(Meta);

	protected readonly buildVersion = this.meta.getTag('name="homepage-version"')?.content ?? '';
	protected readonly imprintLabel = translateSignal(i18nTextModules.homepage.AppComponent.footer.lbl.Imprint);
	protected readonly storybookUrl = environment.production ? '/storybook/' : 'http://localhost:6006/';

	private readonly homeLabel = translateSignal(i18nTextModules.homepage.AppComponent.menu.lbl.Home);
	private readonly paintRackLabel = translateSignal(i18nTextModules.homepage.AppComponent.menu.lbl.PaintRack);
	private readonly inDevelopmentLabel = translateSignal(i18nTextModules.homepage.AppComponent.menu.lbl.InDevelopment);
	private readonly testLabel = translateSignal(i18nTextModules.homepage.AppComponent.menu.lbl.Test);

	// Keep the menu stable until a label changes through the active language.
	protected readonly menuItems = computed<MenuItem[]>(() => [
		{
			id: 'home',
			label: this.homeLabel(),
			icon: IconDefinition.HOUSE,
			route: '/'
		},
		{
			id: 'paint-rack',
			label: this.paintRackLabel(),
			icon: IconDefinition.BRUSH,
			route: '/paint-rack'
		},
		...(environment.production
			? []
			: [
					{
						id: 'dev',
						label: this.inDevelopmentLabel(),
						icon: IconDefinition.BRUSH,
						route: '/dev',
						children: [
							{ id: 'test', label: this.testLabel(), route: '/dev/test' },
							{ id: 'demo', label: 'DEMO', route: '/dev/demo' }
						]
					}
				])
	]);

	constructor() {
		this.meta.addTags([
			{ name: 'robots', content: 'index, follow' },
			{ name: 'author', content: 'Frank-Peter Andrä' },
			{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
			{ charset: 'UTF-8' }
		]);
	}

	ngOnInit(): void {
		if (environment.production) {
			Logger.setProductionMode({ disable: true });
		}
	}
}
