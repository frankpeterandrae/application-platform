/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CardComponent, TextareaComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/** Displays textarea usage examples. */
@Component({
	selector: 'demo-textarea',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [TextareaComponent, DemoThemeContainerComponent, ReactiveFormsModule, CardComponent, JsonPipe],
	templateUrl: './textarea-demo.component.html'
})
export class TextareaDemoComponent {
	protected readonly basicLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TextareaDemo.Basic);
	protected readonly descriptionLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TextareaDemo.Description);
	protected readonly disabledLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TextareaDemo.Disabled);
	protected readonly valuesLabel = translateSignal(i18nTextModules['demo-feature'].Examples.TextareaDemo.Values);

	protected readonly demoForm = new FormGroup({
		comment: new FormControl('', [Validators.required, Validators.minLength(10)]),
		description: new FormControl(''),
		disabledTextarea: new FormControl({ value: 'This textarea is disabled', disabled: true })
	});

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].Textarea.lbl.Title,
		description: i18nTextModules['demo-feature'].Textarea.lbl.Description,
		usage: String.raw`<theme-textarea\n\t[label]="'Comments'"\n\t[placeholder]="'Enter your comments...'"\n\t[formControl]="commentControl"\n></theme-textarea>`,
		definition: {
			span: 12,
			rows: [
				{
					columns: [
						{ value: 'label', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Textarea.lbl.LabelDescription,
							span: 5,
							columntype: 'string',
							type: 'string'
						}
					]
				},
				{
					columns: [
						{ value: 'placeholder', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Textarea.lbl.PlaceholderDescription,
							span: 5,
							columntype: 'string',
							type: 'string'
						}
					]
				},
				{
					columns: [
						{ value: 'isDynamic', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].Textarea.lbl.IsDynamicDescription,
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
