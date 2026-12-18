/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By, Meta } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { FooterComponent } from '@application-platform/shared/ui-theme';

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
		const shell = fixture.nativeElement as HTMLElement;

		expect(shell.querySelector('theme-header')).not.toBeNull();
		expect(shell.querySelector('theme-language-toggle')).not.toBeNull();
		expect(shell.querySelector('router-outlet')).not.toBeNull();
		expect(shell.querySelector('theme-footer > footer')).not.toBeNull();
	});

	it('should provide the legal notice link and build version to the shared footer', () => {
		const footer = fixture.debugElement.query(By.directive(FooterComponent));

		const component = footer.componentInstance as FooterComponent;
		const element = footer.nativeElement as HTMLElement;

		expect(element.querySelector('a[href="/impressum"]')?.textContent?.trim()).toBe('Legal notice');

		expect(component.buildVersion()).toBe('1.2.3');
	});

	it('should keep the legal notice link available without build metadata', () => {
		fixture.destroy();
		TestBed.inject(Meta).removeTag('name="homepage-version"');

		fixture = TestBed.createComponent(AppComponent);
		fixture.detectChanges();

		const footer = fixture.debugElement.query(By.directive(FooterComponent));

		const component = footer.componentInstance as FooterComponent;
		const element = footer.nativeElement as HTMLElement;

		expect(element.querySelector('a[href="/impressum"]')?.textContent?.trim()).toBe('Legal notice');

		expect(component.buildVersion()).toBe('');
	});

	it('shows the demo link in development', () => {
		const demoLink = fixture.nativeElement.querySelector('nav a[href="/dev/demo"]');

		expect(Boolean(demoLink)).toBe(!environment.production);
	});

	it('should provide a link to Storybook in the shared footer', () => {
		const footer = fixture.debugElement.query(By.directive(FooterComponent));
		const element = footer.nativeElement as HTMLElement;

		const expectedUrl = environment.production ? '/storybook/' : 'http://localhost:6006/';

		const link = element.querySelector(`a[href="${expectedUrl}"]`);

		expect(link?.textContent?.trim()).toBe('Storybook');
	});
});
