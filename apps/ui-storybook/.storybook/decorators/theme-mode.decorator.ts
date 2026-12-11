/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Decorator } from '@storybook/angular-vite';

export const themeModeDecorator: Decorator = (story, context) => {
	const mode = context.globals['themeMode'];
	const root = document.documentElement;

	if (mode === 'light' || mode === 'dark') {
		root.dataset['themeMode'] = mode;
	} else {
		delete root.dataset['themeMode'];
	}

	return story();
};
