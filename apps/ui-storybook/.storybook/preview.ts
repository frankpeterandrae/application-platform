/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideHttpClient } from '@angular/common/http';
import { createTranslocoConfig } from '@application-platform/config';
import { ScopedTranslationServiceInterface } from '@application-platform/interfaces';
import { ScopedTranslationService, TranslocoHttpLoader } from '@application-platform/shared-ui';
import { provideTransloco } from '@jsverse/transloco';
import { provideFastSVG } from '@push-based/ngx-fast-svg';
import { applicationConfig, type Preview } from '@storybook/angular-vite';

// eslint-disable-next-line @nx/enforce-module-boundaries
import homepage from '../../../libs/shared/ui-theme/src/lib/theme/themes/homepage-theme.scss?inline';
// eslint-disable-next-line @nx/enforce-module-boundaries
import starmap from '../../../libs/shared/ui-theme/src/lib/theme/themes/starmap-theme.scss?inline';
// eslint-disable-next-line @nx/enforce-module-boundaries
import streamOverlay from '../../../libs/shared/ui-theme/src/lib/theme/themes/stream-overlay.scss?inline';
// eslint-disable-next-line @nx/enforce-module-boundaries
import z21 from '../../../libs/shared/ui-theme/src/lib/theme/themes/z21-theme.scss?inline';

const themes = { homepage, z21, streamOverlay, starmap };
const themeStyle = document.createElement('style');
document.head.append(themeStyle);

const preview: Preview = {
	initialGlobals: { appTheme: 'homepage', themeMode: 'system' },
	globalTypes: {
		appTheme: {
			name: 'Application theme',
			toolbar: { icon: 'paintbrush', items: Object.keys(themes), dynamicTitle: true }
		},
		themeMode: {
			name: 'Theme mode',
			toolbar: { icon: 'circlehollow', items: ['system', 'light', 'dark'], dynamicTitle: true }
		}
	},
	decorators: [
		applicationConfig({
			providers: [
				provideHttpClient(),
				provideFastSVG({ url: (path) => `/assets/${path}.svg` }),
				provideTransloco({ config: createTranslocoConfig(false), loader: TranslocoHttpLoader }),
				{ provide: ScopedTranslationServiceInterface, useExisting: ScopedTranslationService }
			]
		}),
		// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
		(story, { globals }) => {
			themeStyle.textContent = themes[globals['appTheme'] as keyof typeof themes] ?? homepage;
			const mode = globals['themeMode'];
			if (mode === 'light' || mode === 'dark') {
				document.documentElement.setAttribute('data-theme-mode', mode);
			} else {
				document.documentElement.removeAttribute('data-theme-mode');
			}
			return story();
		}
	]
};

export default preview;
