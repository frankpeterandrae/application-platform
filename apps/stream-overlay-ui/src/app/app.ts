/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from './i18n/i18n';

/**
 * Root component of the stream overlay UI application.
 *
 * Provides the router outlet used to render the dashboard and overlay views.
 */
@Component({
	imports: [RouterModule],
	selector: 'stream-overlay-root',
	templateUrl: './app.html'
})
export class App {
	private readonly documentTitle = inject(Title);
	private readonly appTitle = translateSignal(i18nTextModules['stream-overlay-ui'].App.Title);

	constructor() {
		effect(() => {
			const title = this.appTitle();
			if (title) {
				this.documentTitle.setTitle(title);
			}
		});
	}
}
