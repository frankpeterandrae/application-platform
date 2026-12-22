/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { applicationConfig, type Preview } from '@storybook/angular-vite';

import { languageDecorator } from './decorators/language.decorator';
import { themeModeDecorator } from './decorators/theme-mode.decorator';
import { themeDecorator } from './decorators/theme.decorator';
import { ThemedDocsContainer } from './docs/docs-container';
import { storybookProviders } from './providers';

// Storybook evaluates storySort as plain JavaScript, so type it from outside.
type SortEntry = { title: string; type: string };
type SortedPreview = Preview & {
	parameters: { options: { storySort: (a: SortEntry, b: SortEntry) => number } };
};

const preview: SortedPreview = {
	decorators: [
		applicationConfig({
			providers: storybookProviders
		}),
		languageDecorator,
		themeDecorator,
		themeModeDecorator
	],
	globalTypes: {
		language: {
			description: 'Component language',
			toolbar: {
				title: 'Language',
				icon: 'globe',
				items: [
					{ value: 'de', title: 'Deutsch', right: 'DE' },
					{ value: 'en', title: 'English', right: 'EN' }
				],
				dynamicTitle: true
			}
		},
		theme: {
			description: 'Application theme',
			toolbar: {
				title: 'Theme',
				icon: 'paintbrush',
				items: [
					{ value: 'homepage', title: 'Homepage' },
					{ value: 'z21', title: 'Z21' },
					{ value: 'stream-overlay', title: 'Stream-App' },
					{ value: 'starmap', title: 'Starmap' }
				],
				dynamicTitle: true
			}
		},
		themeMode: {
			description: 'Application color scheme',
			toolbar: {
				title: 'Color scheme',
				icon: 'contrast',
				items: [
					{ value: 'system', title: 'System' },
					{ value: 'light', title: 'Light', icon: 'sun' },
					{ value: 'dark', title: 'Dark', icon: 'moon' }
				],
				dynamicTitle: true
			}
		}
	},
	initialGlobals: {
		language: 'en',
		theme: 'homepage',
		themeMode: 'system'
	},
	parameters: {
		docs: {
			container: ThemedDocsContainer,
			codePanel: true,
			source: {
				transform: (code: string) =>
					code.replace(/from ['"]\.\/[\w-]+\.(?:component|directive)['"]/g, "from '@application-platform/shared-ui-theme'")
			}
		},
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i
			}
		},
		a11y: {
			test: 'error'
		},
		options: {
			storySort: (a, b) => {
				const order = [
					'Foundations/Introduction',
					'Foundations/Themes',
					'Foundations/Colors',
					'Foundations/Typography',
					'Foundations/Icons',
					'Foundations/Spacing',
					'Foundations/Layout',
					'Foundations/Surfaces',
					'Foundations/Utility Classes',
					'Foundations/Accessibility'
				];

				const aIndex = order.indexOf(a.title);
				const bIndex = order.indexOf(b.title);

				const aOrder = aIndex === -1 ? order.length : aIndex;
				const bOrder = bIndex === -1 ? order.length : bIndex;

				if (aOrder !== bOrder) {
					return aOrder - bOrder;
				}

				if (a.title !== b.title) {
					return a.title.localeCompare(b.title, 'en', {
						numeric: true
					});
				}

				if (a.type !== b.type) {
					return a.type === 'docs' ? -1 : 1;
				}

				return 0;
			}
		}
	},
	tags: ['autodocs']
};

export default preview;
