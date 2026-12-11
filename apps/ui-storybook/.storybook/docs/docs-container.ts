/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { DocsContainer } from '@storybook/addon-docs/blocks';
import { type ComponentProps, type ReactElement, createElement, useEffect, useState } from 'react';
import { themes } from 'storybook/theming';

type DocsContainerProps = ComponentProps<typeof DocsContainer>;

/**
 * Determines the active color scheme of the preview.
 */
function isDarkMode(): boolean {
	const mode = document.documentElement.dataset['themeMode'];

	if (mode === 'dark') {
		return true;
	}

	if (mode === 'light') {
		return false;
	}

	return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Synchronizes the documentation theme with the application color scheme.
 */
export function ThemedDocsContainer(props: DocsContainerProps): ReactElement {
	const [darkMode, setDarkMode] = useState(isDarkMode);

	useEffect(() => {
		const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

		const updateTheme = (): void => {
			setDarkMode(isDarkMode());
		};

		const observer = new MutationObserver(updateTheme);

		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['data-theme-mode']
		});

		mediaQuery.addEventListener('change', updateTheme);

		updateTheme();

		return (): void => {
			observer.disconnect();
			mediaQuery.removeEventListener('change', updateTheme);
		};
	}, []);

	return createElement(DocsContainer, {
		...props,
		theme: darkMode ? themes.dark : themes.light
	});
}
