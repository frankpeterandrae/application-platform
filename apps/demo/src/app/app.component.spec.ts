/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, assert } from 'vitest';

import { setupTestingModule } from '../test-setup';

import { AppComponent } from './app.component';

describe('AppComponent', () => {
	let fixture: ComponentFixture<AppComponent>;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [AppComponent],
			providers: [provideRouter([])]
		});

		fixture = TestBed.createComponent(AppComponent);
		fixture.detectChanges();
	});

	afterEach(() => {
		document.getElementById('homepage-theme')?.remove();
		document.documentElement.removeAttribute('data-theme-mode');
	});

	it('should render the application shell', () => {
		expect(fixture.nativeElement.querySelector('theme-header')).not.toBeNull();
		expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
		expect(fixture.nativeElement.querySelector('theme-footer')).not.toBeNull();
	});

	it('overrides the system color scheme without changing the selected palette', () => {
		const select = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>('label select');
		assert(select);
		const root = document.documentElement;
		const stylesheet = document.querySelector<HTMLLinkElement>('link#homepage-theme');

		for (const mode of ['dark', 'light', 'system']) {
			select.value = mode;
			select.dispatchEvent(new Event('change'));
			expect(root.getAttribute('data-theme-mode')).toBe(mode === 'system' ? null : mode);
			expect(stylesheet?.getAttribute('href')).toBe('homepage-theme.css');
		}
	});

	it('switches the active stylesheet through the rendered theme selector', () => {
		const select = (fixture.nativeElement as HTMLElement).querySelector<HTMLSelectElement>('theme-dropdown-select select');
		assert(select);
		const stylesheet = document.querySelector<HTMLLinkElement>('link#homepage-theme');
		expect(stylesheet?.getAttribute('href')).toBe('homepage-theme.css');

		const themes = ['homepage', 'z21', 'stream-overlay', 'starmap'];
		expect(select.options).toHaveLength(themes.length);

		for (const index of [1, 2, 3, 0]) {
			select.value = String(index);
			select.dispatchEvent(new Event('change'));
			fixture.detectChanges();
			expect(stylesheet?.getAttribute('href')).toBe(`${themes[index]}-theme.css`);
		}
		expect(document.querySelectorAll('link#homepage-theme')).toHaveLength(1);
	});
});
