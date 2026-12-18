/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Decorator } from '@storybook/angular-vite';

// eslint-disable-next-line @nx/enforce-module-boundaries
import homepageTheme from '../../../../libs/shared/ui-theme/src/lib/theme/themes/homepage-theme.scss?inline';
// eslint-disable-next-line @nx/enforce-module-boundaries
import starmapTheme from '../../../../libs/shared/ui-theme/src/lib/theme/themes/starmap-theme.scss?inline';
// eslint-disable-next-line @nx/enforce-module-boundaries
import streamOverlayTheme from '../../../../libs/shared/ui-theme/src/lib/theme/themes/stream-overlay.scss?inline';
// eslint-disable-next-line @nx/enforce-module-boundaries
import z21Theme from '../../../../libs/shared/ui-theme/src/lib/theme/themes/z21-theme.scss?inline';

const themes = {
	homepage: homepageTheme,
	z21: z21Theme,
	'stream-overlay': streamOverlayTheme,
	starmap: starmapTheme
} as const;

type Theme = keyof typeof themes;

const themeStylesheetId = 'storybook-application-theme';

/**
 * Applies the selected application theme to the Storybook preview.
 */
function applyTheme(theme: Theme): void {
	let stylesheet = document.querySelector<HTMLStyleElement>(`style#${themeStylesheetId}`);

	if (!stylesheet) {
		stylesheet = document.createElement('style');
		stylesheet.id = themeStylesheetId;
		document.head.appendChild(stylesheet);
	}

	const css = themes[theme].replace(/url\((\s*['"]?)\/assets\//g, 'url($1assets/');

	if (stylesheet.textContent !== css) {
		stylesheet.textContent = css;
	}
}

export const themeDecorator: Decorator = (story, context) => {
	const theme = context.globals['theme'] as Theme;

	applyTheme(Object.hasOwn(themes, theme) ? theme : 'homepage');

	return story();
};
