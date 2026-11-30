/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { ɵSharedStylesHost } from '@angular/platform-browser';
import { CardComponent, MenuItem, SidebarComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';
import { PrismComponent } from '../shared/prism/prism.component';

import { Description } from './description';

/** Provides the shared layout and documentation sections for demo pages. */
@Component({
	selector: 'demo-theme',
	providers: [provideTranslocoScope(Scopes.DEMO_FEATURE)],
	imports: [NgTemplateOutlet, SidebarComponent, CardComponent, PrismComponent],
	styleUrls: ['./demo-theme-container.component.scss'],
	templateUrl: './demo-theme-container.component.html'
})
export class DemoThemeContainerComponent {
	protected readonly usageLabel = translateSignal(i18nTextModules['demo-feature'].DemoThemeContainer.lbl.Usage);
	protected readonly propsInterfaceLabel = translateSignal(i18nTextModules['demo-feature'].DemoThemeContainer.lbl.PropsInterface);
	protected readonly optionalLabel = translateSignal(i18nTextModules['demo-feature'].DemoThemeContainer.lbl.Optional);

	private readonly sharedStylesHost = inject(ɵSharedStylesHost);

	public readonly description = input<Description>({ title: '', description: '' });

	constructor() {
		this.sharedStylesHost.addStyles([], ['/assets/demo-feature/css/prism.css']);
	}

	private readonly menuEntries = [
		{ id: 'button', key: i18nTextModules['demo-feature'].Button.lbl.Title, route: '../button' },
		{ id: 'buttonBar', key: i18nTextModules['demo-feature'].ButtonBar.lbl.Title, route: '../button-bar' },
		{ id: 'card', key: i18nTextModules['demo-feature'].Card.lbl.Title, route: '../card' },
		{ id: 'checkbox', key: i18nTextModules['demo-feature'].Checkbox.lbl.Title, route: '../checkbox' },
		{ id: 'colors', key: i18nTextModules['demo-feature'].Colors.lbl.Title, route: '../colors' },
		{ id: 'dialog', key: i18nTextModules['demo-feature'].Dialog.lbl.Title, route: '../dialog' },
		{ id: 'dropdown', key: i18nTextModules['demo-feature'].Dropdown.lbl.Title, route: '../dropdown-select' },
		{ id: 'footer', key: i18nTextModules['demo-feature'].Footer.lbl.Title, route: '../footer' },
		{ id: 'header', key: i18nTextModules['demo-feature'].Header.lbl.Title, route: '../header' },
		{ id: 'icons', key: i18nTextModules['demo-feature'].Icon.lbl.Title, route: '../icons' },
		{ id: 'imageLoader', key: i18nTextModules['demo-feature'].ImageLoader.lbl.Title, route: '../image-loader' },
		{ id: 'input', key: i18nTextModules['demo-feature'].Input.lbl.Title, route: '../input' },
		{
			id: 'languageToggle',
			key: i18nTextModules['demo-feature'].LanguageToggle.lbl.Title,
			route: '../language-toggle'
		},
		{ id: 'rangeInput', key: i18nTextModules['demo-feature'].RangeInput.lbl.Title, route: '../range-input' },
		{ id: 'select', key: i18nTextModules['demo-feature'].Select.lbl.Title, route: '../select' },
		{ id: 'tabs', key: i18nTextModules['demo-feature'].Tabs.lbl.Title, route: '../tabs' },
		{ id: 'textarea', key: i18nTextModules['demo-feature'].Textarea.lbl.Title, route: '../textarea' },
		{ id: 'tooltip', key: i18nTextModules['demo-feature'].Tooltip.lbl.Title, route: '../tooltip' },
		{ id: 'treeView', key: i18nTextModules['demo-feature'].TreeView.lbl.Title, route: '../tree-view' },
		{ id: 'typography', key: i18nTextModules['demo-feature'].Typography.lbl.Title, route: '../typography' }
	];

	private readonly menuLabels = translateSignal<string[]>(this.menuEntries.map(({ key }) => key));

	protected readonly menuItems = computed<MenuItem[]>(() => {
		const labels = this.menuLabels();
		return this.menuEntries.map(({ id, route }, index) => ({ id, route, label: labels[index] ?? '' }));
	});

	private readonly descriptionKeys = computed(() => {
		const { title, description, definition } = this.description();
		const columnKeys =
			definition?.rows.flatMap(({ columns }) =>
				columns.filter(({ columntype }) => columntype === 'string').map(({ value }) => value)
			) ?? [];
		return [...new Set([title, description, ...columnKeys].filter((key): key is string => !!key))];
	});

	private readonly descriptionLabels = translateSignal(this.descriptionKeys);

	protected readonly descriptionTranslations = computed(() => {
		const labels = this.descriptionLabels();
		return new Map(this.descriptionKeys().map((key, index) => [key, labels[index] ?? '']));
	});
}
