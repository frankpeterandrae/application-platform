/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { ButtonColorDefinition, ButtonComponent, IconDefinition } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/**
 * Demo page for the button component.
 */
@Component({
	selector: 'demo-button',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [ButtonComponent, DemoThemeContainerComponent],
	templateUrl: './button-demo.component.html'
})
export class ButtonDemoComponent {
	protected readonly colorsLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ButtonDemo.Colors);
	protected readonly tableHeaderVarianteLabel = translateSignal(i18nTextModules['demo-feature'].Button.lbl.TableHeaderVariante);
	protected readonly tableHeaderEnabledLabel = translateSignal(i18nTextModules['demo-feature'].Common.lbl.TableHeaderEnabled);
	protected readonly tableHeaderDisabledLabel = translateSignal(i18nTextModules['demo-feature'].Common.lbl.TableHeaderDisabled);
	protected readonly defaultExplicitLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ButtonDemo.DefaultExplicit);
	protected readonly defaultImplicitLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ButtonDemo.DefaultImplicit);
	protected readonly iconsLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ButtonDemo.Icons);
	protected readonly leadingIconLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ButtonDemo.LeadingIcon);
	protected readonly trailingIconLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ButtonDemo.TrailingIcon);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;
	protected readonly IconDefinition = IconDefinition;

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
