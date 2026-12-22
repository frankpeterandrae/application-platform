/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TestBed } from '@angular/core/testing';
import type { ScopedTranslationServiceInterface } from '@application-platform/interfaces';
import { TranslocoService } from '@jsverse/transloco';
import { BehaviorSubject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';

import { ScopedTranslationService } from './scoped-translation.service';

describe('ScopedTranslationService', () => {
	let service: ScopedTranslationServiceInterface;
	let language$: BehaviorSubject<string>;

	const setActiveLang = vi.fn();
	const getAvailableLangs = vi.fn<TranslocoService['getAvailableLangs']>();

	beforeEach(async () => {
		language$ = new BehaviorSubject<string>('en');

		getAvailableLangs.mockReset();
		getAvailableLangs.mockReturnValue(['en', 'de']);

		setActiveLang.mockReset();
		setActiveLang.mockImplementation((language: string) => language$.next(language));

		await setupTestingModule({
			providers: [
				ScopedTranslationService,
				{
					provide: TranslocoService,
					useValue: {
						langChanges$: language$.asObservable(),
						getActiveLang: () => language$.value,
						getAvailableLangs,
						setActiveLang
					}
				}
			]
		});

		service = TestBed.inject(ScopedTranslationService);
	});

	it('preserves the initially active language', () => {
		expect(service.currentLang()).toBe('en');

		expect(setActiveLang).not.toHaveBeenCalled();
	});

	it('toggles the active language', () => {
		service.toggleLanguage();

		expect(setActiveLang).toHaveBeenCalledExactlyOnceWith('de');
		expect(service.currentLang()).toBe('de');
	});

	it('toggles back to the previous language', () => {
		language$.next('de');

		service.toggleLanguage();

		expect(setActiveLang).toHaveBeenCalledExactlyOnceWith('en');
		expect(service.currentLang()).toBe('en');
	});

	it('supports language definitions provided as objects', () => {
		getAvailableLangs.mockReturnValue([
			{ id: 'en', label: 'English' },
			{ id: 'de', label: 'German' }
		]);

		service.toggleLanguage();

		expect(setActiveLang).toHaveBeenCalledExactlyOnceWith('de');
		expect(service.currentLang()).toBe('de');
	});

	it('preserves the active language when no alternative is available', () => {
		getAvailableLangs.mockReturnValue(['en']);

		service.toggleLanguage();

		expect(setActiveLang).not.toHaveBeenCalled();
		expect(service.currentLang()).toBe('en');
	});

	it('preserves the active language when no languages are available', () => {
		getAvailableLangs.mockReturnValue([]);

		service.toggleLanguage();

		expect(setActiveLang).not.toHaveBeenCalled();
		expect(service.currentLang()).toBe('en');
	});

	it('synchronizes external language changes', () => {
		language$.next('de');

		expect(service.currentLang()).toBe('de');

		language$.next('en');

		expect(service.currentLang()).toBe('en');
	});
});
