/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { DestroyRef, inject, provideAppInitializer } from '@angular/core';
import { Scopes } from '@application-platform/shared-ui';
import { TranslocoService } from '@jsverse/transloco';
import { applicationConfig, type Decorator } from '@storybook/angular-vite';
import { BehaviorSubject, distinctUntilChanged, firstValueFrom, forkJoin } from 'rxjs';

const language$ = new BehaviorSubject<string>('de');

export const languageDecorator: Decorator = (story, context) => {
	const language = context.globals['language'] === 'en' ? 'en' : 'de';

	language$.next(language);

	return applicationConfig({
		providers: [
			provideAppInitializer(async (): Promise<void> => {
				const transloco = inject(TranslocoService);
				const destroyRef = inject(DestroyRef);

				const subscription = language$.pipe(distinctUntilChanged()).subscribe((lang) => transloco.setActiveLang(lang));

				destroyRef.onDestroy(() => subscription.unsubscribe());

				await firstValueFrom(
					forkJoin([
						transloco.load('de'),
						transloco.load('en'),
						transloco.load(`${Scopes.THEME}/de`),
						transloco.load(`${Scopes.THEME}/en`)
					])
				);
			})
		]
	})(story, context);
};
