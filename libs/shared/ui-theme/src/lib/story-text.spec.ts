/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TestBed } from '@angular/core/testing';
import '@application-platform/shared-testing/analog';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';

import { expectedText, storyText, StoryTextPipe } from './story-text';

describe('Storybook translations', () => {
	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [
				TranslocoTestingModule.forRoot({
					preloadLangs: true,
					translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'de'], reRenderOnLangChange: true },
					langs: {
						en: {
							storybook: {
								common: { save: 'Save', cancel: 'Cancel' },
								forms: { value: 'Value' },
								status: { connected: 'Connected' },
								input: { label: 'Username' }
							}
						},
						de: { storybook: { common: { save: 'Speichern' }, forms: { value: 'Wert' }, status: { connected: 'Verbunden' } } }
					}
				})
			]
		}).compileComponents();
	});

	it('updates common, form and component labels without recreating the translator', () => {
		const text = TestBed.runInInjectionContext(() => storyText('status'));
		const service = TestBed.inject(TranslocoService);
		expect(text('Save')).toBe('Save');
		service.setActiveLang('de');
		expect(text('Save')).toBe('Speichern');
		expect(text('Value')).toBe('Wert');
		expect(text('Connected')).toBe('Verbunden');
		service.setActiveLang('en');
		expect(text('Connected')).toBe('Connected');
	});

	it('preserves custom controls, missing translations and omitted inputs', () => {
		TestBed.inject(TranslocoService).setActiveLang('de');
		const text = TestBed.runInInjectionContext(() => storyText('input'));
		expect(text('Username')).toBe('Username');
		expect(text('Cancel')).toBe('Cancel');
		expect(text('Connected')).toBe('Connected');
		expect(text('Custom')).toBe('Custom');
		expect(text('')).toBe('');
		expect(text(undefined)).toBeUndefined();
	});

	it('uses shared labels when a component has no catalog section', () => {
		TestBed.inject(TranslocoService).setActiveLang('de');
		const text = TestBed.runInInjectionContext(() => storyText('button'));

		expect(text('Save')).toBe('Speichern');
		expect(text('Connected')).toBe('Connected');
	});

	it('translates scalar inputs and caches buttons until the language or source changes', () => {
		const pipe = TestBed.runInInjectionContext(() => new StoryTextPipe());
		const callback = vi.fn();
		const buttons = [{ buttonText: 'Save', callback, id: 'save' }];
		const initial = pipe.transform(buttons);
		expect(pipe.transform(buttons)).toBe(initial);
		TestBed.inject(TranslocoService).setActiveLang('de');
		expect(pipe.transform('Connected')).toBe('Verbunden');
		expect(pipe.transform(undefined)).toBeUndefined();
		const translated = pipe.transform(buttons);
		expect(translated).toEqual([{ buttonText: 'Speichern', callback, id: 'save' }]);
		expect(pipe.transform(buttons)).toBe(translated);
		expect(buttons[0].buttonText).toBe('Save');
		expect(pipe.transform([{ buttonText: 'Custom' }])).toEqual([{ buttonText: 'Custom' }]);
	});
});

describe('expectedText', () => {
	it('uses the toolbar language and defaults to English', () => {
		expect(expectedText({ language: 'de' })('Save', 'Speichern')).toBe('Speichern');
		expect(expectedText({ language: 'en' })('Save', 'Speichern')).toBe('Save');
		expect(expectedText({})('Save', 'Speichern')).toBe('Save');
	});
});
