/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { NotificationContainerComponent } from '@application-platform/shared/ui-theme';
import { translateSignal } from '@jsverse/transloco';
import { distinctUntilChanged, filter, map } from 'rxjs';

import { i18nTextModules } from './i18n/i18n';

/**
 * Root component of the stream overlay UI application.
 *
 * Provides the router outlet used to render the dashboard and overlay views.
 * Notifications are enabled through the route configuration.
 */
@Component({
	imports: [RouterModule, NotificationContainerComponent],
	selector: 'stream-overlay-root',
	templateUrl: './app.component.html'
})
export class AppComponent {
	private readonly documentTitle = inject(Title);
	private readonly router = inject(Router);
	private readonly appTitle = translateSignal(i18nTextModules['stream-overlay-ui'].App.Title);

	protected readonly showNotifications = toSignal(
		this.router.events.pipe(
			filter((event) => event instanceof NavigationEnd),
			map(() => this.notificationsEnabled()),
			distinctUntilChanged()
		),
		{ initialValue: this.notificationsEnabled() }
	);

	constructor() {
		effect(() => {
			const title = this.appTitle();

			if (title) {
				this.documentTitle.setTitle(title);
			}
		});
	}

	/**
	 * Determines whether the active top-level route enables notifications.
	 *
	 * @returns Whether notifications should be displayed.
	 */
	private notificationsEnabled(): boolean {
		return this.router.routerState.snapshot.root.firstChild?.data['showNotifications'] === true;
	}
}
