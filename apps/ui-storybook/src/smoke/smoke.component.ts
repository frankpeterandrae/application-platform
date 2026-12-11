/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslocoService } from '@jsverse/transloco';

/**
 * Smoke component for verifying the Storybook infrastructure.
 */
@Component({
	selector: 'fpa-storybook-smoke',
	standalone: true,
	template: `
		<p>{{ text() }}</p>
		<p>Active language: {{ activeLanguage() }}</p>
	`
})
export class SmokeComponent {
	private readonly transloco = inject(TranslocoService);

	protected readonly text = input('Storybook works!');

	protected readonly activeLanguage = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
}
