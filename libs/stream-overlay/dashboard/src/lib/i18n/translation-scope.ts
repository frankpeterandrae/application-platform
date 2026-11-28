import type { Translation } from '@jsverse/transloco';

export const translationScope = {
	scope: 'streamDashboard',
	loader: {
		de: (): Promise<Translation> => import('../../assets/i18n/de.json').then((module) => module.default),
		en: (): Promise<Translation> => import('../../assets/i18n/en.json').then((module) => module.default)
	}
};
