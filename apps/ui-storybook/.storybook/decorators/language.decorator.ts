/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { DestroyRef, inject, provideAppInitializer } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { applicationConfig, type Decorator } from '@storybook/angular-vite';
import { BehaviorSubject, distinctUntilChanged } from 'rxjs';

const language$ = new BehaviorSubject<string>('de');

export const languageDecorator: Decorator = (story, context) => {
	const language = context.globals['language'] === 'en' ? 'en' : 'de';

	language$.next(language);

	return applicationConfig({
		providers: [
			provideAppInitializer((): void => {
				const transloco = inject(TranslocoService);
				const destroyRef = inject(DestroyRef);

				const subscription = language$.pipe(distinctUntilChanged()).subscribe((lang) => transloco.setActiveLang(lang));

				destroyRef.onDestroy(() => subscription.unsubscribe());
			})
		]
	})(story, context);
};
