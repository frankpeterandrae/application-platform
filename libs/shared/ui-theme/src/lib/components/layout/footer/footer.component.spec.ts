/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import { setupTestingModule } from '../../../../test-setup';

import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
	let fixture: ComponentFixture<FooterComponent>;
	let element: HTMLElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [FooterComponent]
		});

		fixture = TestBed.createComponent(FooterComponent);
		element = fixture.nativeElement as HTMLElement;
		fixture.detectChanges();
	});

	it('should render the application footer with copyright', () => {
		const footer = element.querySelector('footer');

		expect(footer).not.toBeNull();
		expect(footer?.textContent).toContain(`© 2024–${new Date().getFullYear()} Frank-Peter Andrä`);
	});

	it('should render the provided build version', () => {
		fixture.componentRef.setInput('buildVersion', '1.2.3');
		fixture.detectChanges();

		expect(element.querySelector('.fpa-footer-version')?.textContent?.trim()).toBe('Version: 1.2.3');
	});

	it('should hide the version when no build version is provided', () => {
		expect(element.querySelector('.fpa-footer-version')).toBeNull();
	});

	it('should render the version in the active language', async () => {
		const transloco = TestBed.inject(TranslocoService);

		fixture.componentRef.setInput('buildVersion', '1.2.3');

		transloco.setActiveLang('de');
		await fixture.whenStable();
		fixture.detectChanges();

		expect(element.querySelector('.fpa-footer-version')?.textContent).toContain('1.2.3');
	});
});
