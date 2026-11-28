/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { inject } from '@angular/core';
import type { Routes } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { type Observable, take } from 'rxjs';

import { i18nTextModules } from './i18n/i18n';

/**
 * Route configuration for the stream overlay UI application.
 */
export const appRoutes: Routes = [
	{
		path: 'dashboard',
		title: (): Observable<string> =>
			inject(TranslocoService).selectTranslate(i18nTextModules['stream-overlay-ui'].App.Title).pipe(take(1)),
		loadChildren: () => import('@application-platform/stream-overlay-dashboard').then(({ dashboardRoutes }) => dashboardRoutes)
	},
	{
		path: 'overlay',
		title: (): Observable<string> =>
			inject(TranslocoService).selectTranslate(i18nTextModules['stream-overlay-ui'].App.Title).pipe(take(1)),
		loadChildren: () => import('@application-platform/stream-overlay').then(({ overlayRoutes }) => overlayRoutes)
	},
	{
		path: '',
		pathMatch: 'full',
		redirectTo: 'dashboard'
	}
];
