/*
 * Copyright (c) 2026-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';

/** Allows developers to override the system color scheme on the local host. */
@Component({
	selector: 'theme-mode-select',
	templateUrl: './theme-mode-select.component.html',
	styleUrl: './theme-mode-select.component.scss',
	host: { '[hidden]': '!isLocalhost' }
})
export class ThemeModeSelectComponent {
	private readonly document = inject(DOCUMENT);
	private readonly root = this.document.documentElement;
	private readonly location = this.document.location;
	protected readonly isLocalhost =
		['http:', 'https:'].includes(this.location.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(this.location.hostname);
	protected readonly mode = signal(this.root.dataset['themeMode'] ?? 'system');

	protected setMode(mode: string): void {
		if (mode === 'light' || mode === 'dark') {
			this.root.dataset['themeMode'] = mode;
		} else {
			delete this.root.dataset['themeMode'];
		}

		this.mode.set(mode);
	}
}
