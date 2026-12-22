/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

// Ensure the Angular JIT compiler is loaded for tests that require runtime compilation fallback.
import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed, type TestModuleMetadata } from '@angular/core/testing';
import { Scopes } from '@application-platform/shared-angular';
import { setupTestingModule as sharedSetup } from '@application-platform/shared-testing';
import '@application-platform/shared-testing/analog';
import { NfcTagService } from '@application-platform/stream-overlay-data-access';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import de from './assets/i18n/de.json';
import en from './assets/i18n/en.json';

/**
 * Sets up the shared Angular test environment for this library.
 *
 * @param metadata Angular test module metadata.
 * @returns A promise that resolves when the testing module has been compiled.
 */
export async function setupTestingModule({ imports = [], providers = [], declarations }: TestModuleMetadata): Promise<void> {
	providers.unshift({
		provide: NfcTagService,
		useValue: {
			available: signal(true).asReadonly(),
			loading: signal(false).asReadonly(),
			error: signal<string | null>(null).asReadonly(),
			hasTags: () => false,
			refresh: () => undefined
		}
	});

	await sharedSetup(
		{ imports, providers, declarations },
		{ en, de, [`${Scopes.STREAM_DASHBOARD}/en`]: en, [`${Scopes.STREAM_DASHBOARD}/de`]: de },
		{ defaultLang: 'de' }
	);
	await firstValueFrom(TestBed.inject(TranslocoService).load(`${Scopes.STREAM_DASHBOARD}/de`));
}
