import type { Translation } from '@jsverse/transloco';

export const translationScope = {
	scope: 'homepage-feature/i18n',
	loader: {
		de: (): Promise<Translation> => import('../../assets/i18n/de.json').then((module) => module.default),
		en: (): Promise<Translation> => import('../../assets/i18n/en.json').then((module) => module.default)
	}
};
