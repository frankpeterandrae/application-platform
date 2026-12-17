/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { ScopedTranslationServiceInterface } from '@application-platform/interfaces';
import { TranslocoService } from '@jsverse/transloco';

/**
 * Manages the active application language and exposes it as a signal.
 */
@Injectable({ providedIn: 'root' })
export class ScopedTranslationService implements ScopedTranslationServiceInterface {
	private readonly translocoService = inject(TranslocoService);

	public readonly currentLang = toSignal(this.translocoService.langChanges$, {
		initialValue: this.translocoService.getActiveLang()
	});

	/**
	 * Switches to the next available language.
	 */
	public toggleLanguage(): void {
		const availableLangs = this.translocoService.getAvailableLangs();

		const currentLang = this.translocoService.getActiveLang();

		const nextLang = availableLangs.map((lang) => (typeof lang === 'string' ? lang : lang.id)).find((lang) => lang !== currentLang);

		if (nextLang) {
			this.translocoService.setActiveLang(nextLang);
		}
	}
}
