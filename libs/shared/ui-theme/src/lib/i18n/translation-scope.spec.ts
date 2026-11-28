import { describe, expect, it } from 'vitest';

import de from '../../assets/i18n/de.json';
import en from '../../assets/i18n/en.json';

import { translationScope } from './translation-scope';

describe('translationScope', () => {
	it.each([
		{ language: 'de', catalog: de },
		{ language: 'en', catalog: en }
	] as const)('loads the $language catalog', async ({ language, catalog }) => {
		await expect(translationScope.loader[language]()).resolves.toEqual(catalog);
	});
});
