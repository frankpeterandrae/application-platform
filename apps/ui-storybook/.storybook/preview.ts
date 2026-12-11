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

const preview: Preview = {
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
			description: 'Application language',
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
		language: 'de',
		theme: 'homepage',
		themeMode: 'system'
	},
	parameters: {
		docs: {
			container: ThemedDocsContainer
		},
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i
			}
		},
		a11y: {
			test: 'error'
		}
	},
	tags: ['autodocs']
};

export default preview;
