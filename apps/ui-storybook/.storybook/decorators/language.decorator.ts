/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { DestroyRef, inject, provideAppInitializer } from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { TranslocoService } from '@jsverse/transloco';
import { applicationConfig, type Decorator } from '@storybook/angular-vite';
import { BehaviorSubject, distinctUntilChanged, firstValueFrom, forkJoin } from 'rxjs';

// Docs can mount multiple examples with different language overrides.
const languages = new WeakMap<HTMLElement, BehaviorSubject<string>>();

export const languageDecorator: Decorator = (story, context) => {
	const language = context.globals['language'] === 'de' ? 'de' : 'en';

	const language$ = languages.get(context.canvasElement) ?? new BehaviorSubject(language);
	languages.set(context.canvasElement, language$);
	language$.next(language);

	return applicationConfig({
		providers: [
			provideAppInitializer(async (): Promise<void> => {
				const transloco = inject(TranslocoService);
				const destroyRef = inject(DestroyRef);

				const subscription = language$.pipe(distinctUntilChanged()).subscribe((lang) => transloco.setActiveLang(lang));

				subscription.add(
					transloco.langChanges$.subscribe((lang) => {
						context.canvasElement.lang = lang;
					})
				);
				destroyRef.onDestroy(() => subscription.unsubscribe());

				await firstValueFrom(
					forkJoin([
						transloco.load('storybook/en'),
						transloco.load('storybook/de'),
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
