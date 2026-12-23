/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ScopedTranslationService } from '@application-platform/shared-angular';
import { ScopedTranslationServiceMock } from '@application-platform/shared-testing';

import { setupTestingModule } from '../../../../test-setup';

import { LanguageToggleComponent } from './language-toggle.component';

describe('LanguageToggleComponent', () => {
	let component: LanguageToggleComponent;
	let fixture: ComponentFixture<LanguageToggleComponent>;
	let mockTranslationService: ScopedTranslationServiceMock;

	beforeEach(async () => {
		mockTranslationService = new ScopedTranslationServiceMock();

		await setupTestingModule({
			imports: [LanguageToggleComponent],
			providers: [
				{
					provide: ScopedTranslationService,
					useValue: mockTranslationService
				}
			]
		});

		fixture = TestBed.createComponent(LanguageToggleComponent);
		component = fixture.componentInstance;

		fixture.detectChanges();
	});

	it('should toggle the language when the button is clicked', () => {
		const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;

		button.click();

		expect(mockTranslationService.toggleLanguage).toHaveBeenCalledOnce();
	});

	it('should announce the target language for the icon-only button', () => {
		const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
		const decorativeIcons = button.querySelectorAll('[aria-hidden="true"]');

		expect(button.getAttribute('aria-label')).toBe('Switch to German');
		expect(decorativeIcons).toHaveLength(2);

		mockTranslationService.currentLang.set('de');
		fixture.detectChanges();

		expect(button.getAttribute('aria-label')).toBe('Switch to English');
	});
});
