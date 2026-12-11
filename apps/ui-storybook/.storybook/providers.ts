/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideHttpClient, withXhr } from '@angular/common/http';
import { type ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withDisabledInitialNavigation } from '@angular/router';
import { createTranslocoConfig } from '@application-platform/config';
import { ScopedTranslationServiceInterface } from '@application-platform/interfaces';
import { APP_ENVIRONMENT, ScopedTranslationService, TranslocoHttpLoader } from '@application-platform/shared-ui';
import { provideTransloco } from '@jsverse/transloco';
import { provideFastSVG } from '@push-based/ngx-fast-svg';

export const storybookProviders: ApplicationConfig['providers'] = [
	provideZonelessChangeDetection(),
	provideRouter([], withDisabledInitialNavigation()),
	provideHttpClient(withXhr()),
	provideFastSVG({
		url: (path: string): string => (path.includes('/') ? `/assets/${path}.svg` : `/assets/theme/svg/${path}.svg`)
	}),
	provideTransloco({
		config: createTranslocoConfig(false),
		loader: TranslocoHttpLoader
	}),
	{
		provide: ScopedTranslationServiceInterface,
		useClass: ScopedTranslationService
	},
	{
		provide: APP_ENVIRONMENT,
		useValue: {
			production: false,
			baseUrl: ''
		}
	}
];
