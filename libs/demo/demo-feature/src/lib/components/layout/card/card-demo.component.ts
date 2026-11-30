/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { CardComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/** Displays card usage examples. */
@Component({
	selector: 'demo-card',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [CardComponent, DemoThemeContainerComponent],
	templateUrl: './card-demo.component.html'
})
export class CardDemoComponent {
	protected readonly standardLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Standard);
	protected readonly standardTitleLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.StandardTitle);
	protected readonly invertedLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Inverted);
	protected readonly invertedTitleLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.InvertedTitle);
	protected readonly mixedLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Mixed);
	protected readonly variousLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Various);
	protected readonly introLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Intro);
	protected readonly paragraphsLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Paragraphs);
	protected readonly mediaLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Media);
	protected readonly controlsLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Controls);
	protected readonly listsLabel = translateSignal(i18nTextModules['demo-feature'].Examples.CardDemo.Lists);

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].Card.lbl.Title,
		description: i18nTextModules['demo-feature'].Card.lbl.Description,
		usage:
			'<theme-card>\n' +
			'\t<h3>Card Title</h3>\n' +
			'\t<p>Card content goes here...</p>\n' +
			'</theme-card>\n\n' +
			'<theme-card [inverted]="true">\n' +
			'\t<h3>Inverted Card</h3>\n' +
			'\t<p>Inverted card content...</p>\n' +
			'</theme-card>',
		definition: {
			span: 12,
			rows: [
				{
					columns: [
						{ value: 'inverted', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Card.lbl.InvertedDescription,
							span: 5,
							columntype: 'string',
							type: 'boolean'
						}
					]
				}
			]
		}
	};
}
