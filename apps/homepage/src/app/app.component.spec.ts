/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';

import { environment } from '../environments/environment';
import { setupTestingModule } from '../test-setup';

import { AppComponent } from './app.component';

describe('AppComponent', () => {
	let fixture: ComponentFixture<AppComponent>;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [AppComponent],
			providers: [provideRouter([])]
		});

		TestBed.inject(Meta).addTag({ name: 'homepage-version', content: '1.2.3' });
		fixture = TestBed.createComponent(AppComponent);
		fixture.detectChanges();
	});

	afterEach(() => TestBed.inject(Meta).removeTag('name="homepage-version"'));

	it('should render the application shell', () => {
		expect(fixture.nativeElement.querySelector('theme-header')).not.toBeNull();
		expect(fixture.nativeElement.querySelector('theme-language-toggle')).not.toBeNull();
		expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
		expect(fixture.nativeElement.querySelector('footer')).not.toBeNull();
	});

	it('renders the legal notice link, copyright and build version in the footer', () => {
		const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');
		expect(footer?.querySelector('a[href="/impressum"]')?.textContent?.trim()).toBe('Legal notice');
		expect(footer?.textContent).toContain(`© 2024–${new Date().getFullYear()} Frank-Peter Andrä`);
		expect(footer?.querySelector('.homepage-version + a[href="/impressum"]')?.previousElementSibling?.textContent).toContain(
			'Version 1.2.3'
		);
	});

	it('keeps the legal notice link available without build metadata', () => {
		fixture.destroy();
		TestBed.inject(Meta).removeTag('name="homepage-version"');
		fixture = TestBed.createComponent(AppComponent);
		fixture.detectChanges();

		const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');
		expect(footer?.querySelector('a[href="/impressum"]')?.textContent?.trim()).toBe('Legal notice');
		expect(footer?.querySelector('.homepage-version')).toBeNull();
	});

	it('renders navigation links in the active language', async () => {
		const shell = fixture.nativeElement as HTMLElement;
		const home = shell.querySelector<HTMLAnchorElement>('nav a[href="/"]');
		const rack = shell.querySelector<HTMLAnchorElement>('nav a[href="/paint-rack"]');
		const translations = TestBed.inject(TranslocoService);

		translations.setActiveLang('en');
		await fixture.whenStable();
		fixture.detectChanges();
		expect(home?.textContent?.trim()).toBe('Home');
		expect(rack?.textContent?.trim()).toBe('Paint rack');

		translations.setActiveLang('de');
		await fixture.whenStable();
		fixture.detectChanges();
		expect(home?.textContent?.trim()).toBe('Startseite');
		expect(rack?.textContent?.trim()).toBe('Farbregal');
	});

	it('shows the demo link in development', () => {
		const demoLink = fixture.nativeElement.querySelector('nav a[href="/dev/demo"]');

		expect(Boolean(demoLink)).toBe(!environment.production);
	});
});
