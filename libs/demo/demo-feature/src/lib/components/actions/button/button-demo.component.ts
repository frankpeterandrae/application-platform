/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { ButtonColorDefinition, ButtonComponent, IconDefinition } from '@application-platform/shared/ui-theme';
import { TranslationPipe } from '@application-platform/shared-ui';

import { i18nTextModules } from '../../../i18n/i18n';
import { translationScope } from '../../../i18n/translation-scope';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/**
 * Demo page for the button component.
 */
@Component({
	selector: 'demo-button',
	imports: [ButtonComponent, DemoThemeContainerComponent, TranslationPipe],
	templateUrl: './button-demo.component.html'
})
export class ButtonDemoComponent {
	protected readonly exampleTexts = i18nTextModules['demo-feature'];

	protected readonly i18nTextModules = i18nTextModules['demo-feature'];
	protected readonly ButtonColorDefinition = ButtonColorDefinition;
	protected readonly IconDefinition = IconDefinition;
	protected readonly translationScope = translationScope;

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].Button.lbl.Title,
		description: i18nTextModules['demo-feature'].Button.lbl.Description,
		usage:
			'<theme-button\n' +
			'\t[color]="ButtonColorDefinition.PRIMARY"\n' +
			'\t[buttonText]="\'Search\'"\n' +
			'\t[icon]="IconDefinition.SEARCH"\n' +
			'\t[iconEnd]="true"\n' +
			'\t[disabled]="true"\n' +
			'></theme-button>',
		definition: {
			span: 12,
			rows: [
				{
					columns: [
						{ value: 'color', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Button.lbl.ColorDescription,
							span: 5,
							columntype: 'string',
							type: 'ButtonColorDefinition'
						}
					]
				},
				{
					columns: [
						{ value: 'buttonText', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Button.lbl.ButtonTextDescription,
							span: 5,
							columntype: 'string',
							type: 'string'
						}
					]
				},
				{
					columns: [
						{ value: 'icon', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Button.lbl.IconDescription,
							span: 5,
							columntype: 'string',
							type: 'IconDefinition',
							optional: true
						}
					]
				},
				{
					columns: [
						{ value: 'iconEnd', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Button.lbl.IconEndDescription,
							span: 5,
							columntype: 'string',
							type: 'boolean',
							optional: true
						}
					]
				},
				{
					columns: [
						{ value: 'disabled', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Button.lbl.DisabledDescription,
							span: 5,
							columntype: 'string',
							type: 'boolean',
							optional: true
						}
					]
				}
			]
		}
	};
}
