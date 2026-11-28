/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { inject, type Type } from '@angular/core';
import type { Route } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { type Observable, take } from 'rxjs';

import { i18nTextModules } from './i18n/i18n';

export const appRoutes: Route[] = [
	{
		path: '',
		title: (): Observable<string> => inject(TranslocoService).selectTranslate(i18nTextModules.starmap.App.Title).pipe(take(1)),
		/**
		 * Lazy loads the StarmapComponent for the home route.
		 * @returns {Promise<Type<unknown>>} A promise that resolves to the StarmapComponent.
		 */
		loadComponent: (): Promise<Type<unknown>> => import('@application-platform/starmap-editor').then((m) => m.StarmapEditorComponent)
	}
];
