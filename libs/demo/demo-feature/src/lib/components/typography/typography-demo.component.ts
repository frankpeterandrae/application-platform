/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { TranslationPipe } from '@application-platform/shared-ui';

import { i18nTextModules } from '../../i18n/i18n';
import { translationScope } from '../../i18n/translation-scope';
import { DemoThemeContainerComponent } from '../demo-theme-container.component';
import { Description } from '../description';

/** Displays typography samples. */
@Component({
	selector: 'demo-typography',
	imports: [TranslationPipe, DemoThemeContainerComponent],
	templateUrl: './typography-demo.component.html'
})
export class TypographyDemoComponent {
	protected readonly exampleTexts = i18nTextModules['demo-feature'];
	protected readonly translationScope = translationScope;

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].Typography.lbl.Title,
		description: i18nTextModules['demo-feature'].Typography.lbl.Description,
		usage:
			'<h1>Überschrift 1</h1>\n' +
			'<h2>Überschrift 2</h2>\n\n' +
			'<p class="fpa-lead">Lead Text</p>\n' +
			'<p class="fpa-paragraph">Paragraph Text</p>\n' +
			'<p class="fpa-small">Small Text</p>\n' +
			'<p class="fpa-tiny">Tiny Text</p>'
	};
}
