/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { ImageLoaderComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';
import { DemoThemeContainerComponent } from '../../demo-theme-container.component';
import { Description } from '../../description';

/** Displays image loader usage examples. */
@Component({
	selector: 'demo-image-loader',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [ImageLoaderComponent, DemoThemeContainerComponent],
	templateUrl: './image-loader.component.html'
})
export class ImageLoaderDemoComponent {
	protected readonly basicLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ImageLoader.Basic);
	protected readonly featuresLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ImageLoader.Features);
	protected readonly lazyLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ImageLoader.Lazy);
	protected readonly responsiveLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ImageLoader.Responsive);
	protected readonly placeholderLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ImageLoader.Placeholder);
	protected readonly fallbackLabel = translateSignal(i18nTextModules['demo-feature'].Examples.ImageLoader.Fallback);

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].ImageLoader.lbl.Title,
		description: i18nTextModules['demo-feature'].ImageLoader.lbl.Description,
		usage:
			'<theme-image-loader\n' +
			'\t[src]="\'assets/images/example.jpg\'"\n' +
			'\t[alt]="\'Example image\'"\n' +
			'></theme-image-loader>',
		language: 'html',
		definition: {
			span: 12,
			rows: [
				{
					columns: [
						{ value: 'src', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].ImageLoader.lbl.SrcDescription,
							span: 5,
							columntype: 'string',
							type: 'string'
						}
					]
				},
				{
					columns: [
						{ value: 'alt', span: 1, columntype: 'code' },
						{
							value: i18nTextModules['demo-feature'].ImageLoader.lbl.AltDescription,
							span: 5,
							columntype: 'string',
							type: 'string'
						}
					]
				}
			]
		}
	};

	protected readonly exampleImage = 'assets/demo-feature/images/example.jpg';
}
