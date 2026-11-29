/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

// Ensure the Angular JIT compiler is loaded for tests that require runtime compilation fallback.
import '@angular/compiler';
import { TestBed, type TestModuleMetadata } from '@angular/core/testing';
import { setupTestingModule as sharedSetup } from '@application-platform/testing';
import '@application-platform/testing/analog';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import de from './assets/i18n/de.json';
import en from './assets/i18n/en.json';
import { translationScope } from './lib/i18n/translation-scope';

export async function setupTestingModule({ imports = [], providers = [], declarations }: TestModuleMetadata): Promise<void> {
	const englishScope = `${translationScope.scope}/en`;
	const germanScope = `${translationScope.scope}/de`;
	await sharedSetup({ imports, providers, declarations }, { en, de, [englishScope]: en, [germanScope]: de });
	const translations = TestBed.inject(TranslocoService);
	await Promise.all([firstValueFrom(translations.load(englishScope)), firstValueFrom(translations.load(germanScope))]);
}
