/*
 * Copyright (c) 2026. Frank-Peter André
 * All rights reserved.
 */

import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';

import { setupTestingModule } from '../../../test-setup';

import { ThemeModeSelectComponent } from './theme-mode-select.component';

describe('ThemeModeSelectComponent', () => {
	async function render(url: string, initialMode?: 'light' | 'dark') {
		const root = document.createElement('html');
		if (initialMode) {
			root.dataset['themeMode'] = initialMode;
		}

		TestBed.overrideComponent(ThemeModeSelectComponent, {
			add: { providers: [{ provide: DOCUMENT, useValue: { documentElement: root, location: new URL(url) } }] }
		});
		await setupTestingModule({ imports: [ThemeModeSelectComponent] });
		const fixture = TestBed.createComponent(ThemeModeSelectComponent);
		fixture.detectChanges();

		const host = fixture.nativeElement as HTMLElement;
		return { host, root, select: host.querySelector('select') };
	}

	it('defaults to the system preference and applies the selected mode', async () => {
		const { root, select } = await render('http://localhost:4200');
		expect(select?.value).toBe('system');
		if (!select) {
			throw new Error('Expected the theme mode select on localhost');
		}

		for (const mode of ['light', 'dark', 'system']) {
			select.value = mode;
			select.dispatchEvent(new Event('change'));
			expect(root.dataset['themeMode']).toBe(mode === 'system' ? undefined : mode);
		}
	});

	it.each(['http://127.0.0.1:4200', 'https://[::1]:4200'])('shows the existing override on %s', async (url) => {
		const { host, select } = await render(url, 'dark');

		expect(host.hidden).toBe(false);
		expect(select?.value).toBe('dark');
	});

	it.each(['https://example.test', 'https://tauri.localhost', 'tauri://localhost'])('hides the selector on %s', async (url) => {
		const { host, select } = await render(url);

		expect(host.hidden).toBe(true);
		expect(select).toBeNull();
	});
});
