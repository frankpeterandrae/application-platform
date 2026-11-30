/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { IconDefinition, TooltipDirective } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { DemoThemeContainerComponent } from '../../components/demo-theme-container.component';
import { Description } from '../../components/description';
import { i18nTextModules } from '../../i18n/i18n';

/** Displays all available theme icons. */
@Component({
	selector: 'demo-icon',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [FastSvgComponent, TooltipDirective, DemoThemeContainerComponent],
	templateUrl: './icon-demo.component.html'
})
export class IconDemoComponent {
	protected readonly availableIconsLabel = translateSignal(i18nTextModules['demo-feature'].Icon.lbl.AvailableIcons);

	protected readonly IconDefinition = IconDefinition;
	protected readonly icons = Object.values(IconDefinition).filter((icon) => icon !== IconDefinition.NONE);

	protected readonly description: Description = {
		title: i18nTextModules['demo-feature'].Icon.lbl.Title,
		description: i18nTextModules['demo-feature'].Icon.lbl.Description,
		usage: '<fast-svg\n' + '\tclass="fpa-color-main-band"\n' + '\t[name]="IconDefinition.SEARCH"\n' + '\t[size]="\'32\'"\n' + '/>'
	};
}
