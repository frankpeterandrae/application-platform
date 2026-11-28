/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { setupTestingModule } from '../../test-setup';

import { i18nTextModules } from './i18n';

describe('Z21 translations', () => {
	it('loads every generated key in both supported languages', async () => {
		await setupTestingModule({});
		const transloco = TestBed.inject(TranslocoService);

		for (const language of ['de', 'en']) {
			await firstValueFrom(transloco.load(language));

			for (const key of Object.values(i18nTextModules['z21-ui'].Z21)) {
				expect(transloco.translate(key, {}, language)).toBeTruthy();
				expect(transloco.translate(key, {}, language)).not.toBe(key);
			}
		}
	});
});
