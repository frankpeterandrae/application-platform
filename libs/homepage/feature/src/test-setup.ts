/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

// Ensure the Angular JIT compiler is loaded for tests that require runtime compilation fallback.
import '@angular/compiler';
import { TestBed, type TestModuleMetadata } from '@angular/core/testing';
import { Scopes } from '@application-platform/shared-angular';
import { setupTestingModule as sharedSetup } from '@application-platform/shared-testing';
import '@application-platform/shared-testing/analog';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import de from './assets/i18n/de.json';
import en from './assets/i18n/en.json';

export async function setupTestingModule({ imports = [], providers = [], declarations }: TestModuleMetadata): Promise<void> {
	const englishScope = `${Scopes.HOMEPAGE_FEATURE}/en`;
	await sharedSetup({ imports, providers, declarations }, { en, de, [englishScope]: en, [`${Scopes.HOMEPAGE_FEATURE}/de`]: de });
	await firstValueFrom(TestBed.inject(TranslocoService).load(englishScope));
}
