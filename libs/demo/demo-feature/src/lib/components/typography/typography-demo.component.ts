/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../i18n/i18n';
import { DemoThemeContainerComponent } from '../demo-theme-container.component';
import { Description } from '../description';

/** Displays typography samples. */
@Component({
	selector: 'demo-typography',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [DemoThemeContainerComponent],
	templateUrl: './typography-demo.component.html'
})
export class TypographyDemoComponent {
	protected readonly headingsLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TypographyDemo.Headings);
	protected readonly stylesLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TypographyDemo.Styles);
	protected readonly leadLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TypographyDemo.Lead);
	protected readonly paragraphLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TypographyDemo.Paragraph);
	protected readonly smallLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TypographyDemo.Small);
	protected readonly tinyLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TypographyDemo.Tiny);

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
