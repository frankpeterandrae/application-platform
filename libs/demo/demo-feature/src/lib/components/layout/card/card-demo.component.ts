/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { CardComponent } from '@application-platform/shared/ui-theme';
import { TranslationPipe } from '@application-platform/shared-ui';

import { i18nTextModules } from '../../../i18n/i18n';
import { translationScope } from '../../../i18n/translation-scope';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/** Displays card usage examples. */
@Component({
	selector: 'demo-card',
	imports: [TranslationPipe, CardComponent, DemoThemeContainerComponent],
	templateUrl: './card-demo.component.html'
})
export class CardDemoComponent {
	protected readonly exampleTexts = i18nTextModules['demo-feature'];
	protected readonly translationScope = translationScope;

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
