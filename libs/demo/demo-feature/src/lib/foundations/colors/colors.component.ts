/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { TooltipDirective } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { DemoThemeContainerComponent } from '../../components/demo-theme-container.component';
import { Description } from '../../components/description';
import { i18nTextModules } from '../../i18n/i18n';

/**
 * Component representing a color palette with various shades.
 */
@Component({
	selector: 'demo-colors',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [NgClass, TooltipDirective, DemoThemeContainerComponent],

	templateUrl: './colors.component.html',
	styleUrl: './colors.component.scss'
})
export class ColorsComponent {
	protected readonly colorsWithVariationsLabel = translateSignal(i18nTextModules['demo-feature'].Colors.lbl.ColorsWithVariations);
	protected readonly shadesLabel = translateSignal(i18nTextModules['demo-feature'].Colors.lbl.Shades);
	protected readonly tintsLabel = translateSignal(i18nTextModules['demo-feature'].Colors.lbl.Tints);
	protected readonly colorsWithoutVariationsLabel = translateSignal(i18nTextModules['demo-feature'].Colors.lbl.ColorsWithoutVariations);

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].Colors.lbl.Title,
		description: i18nTextModules['demo-feature'].Colors.lbl.Description,
		usage:
			'<!-- Using colors with variants -->\n' +
			'<div class="fpa-bg-light-shades">Light Shades</div>\n' +
			'<div class="fpa-bg-light-shades-s5">Light Shades Shade 5</div>\n' +
			'<div class="fpa-bg-light-shades-t5">Light Shades Tint 5</div>\n\n' +
			'<!-- Using plain colors -->\n' +
			'<div class="fpa-bg-primary">Primary</div>\n'
	};

	protected readonly colorsWithVariables = ['light-shades', 'light-accent', 'main-band', 'dark-accent', 'dark-shades'];

	protected readonly colors = [
		'main-band-highlight',
		'main-band',
		'danger',
		'default',
		'dark-shades-highlight',
		'dark-shades',
		'info',
		'light-shades-highlight',
		'light-shades',
		'primary',
		'light-accent-highlight',
		'light-accent',
		'dark-accent-highlight',
		'dark-accent',
		'success',
		'warning'
	];

	protected readonly shades = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
}
