/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Scopes } from '@application-platform/shared-angular';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { i18nTextModules } from '../../../i18n/i18n';
import type { MenuItem } from '../../../model';
import { UnwrapSignalPipe } from '../../../pipes/unwrap-signal/unwrap-signal.pipe';
import { InputComponent } from '../../forms/input/input.component';

let nextSidebarId = 0;

/**
 * Renders a sidebar navigation with optional filtering.
 */
@Component({
	selector: 'theme-sidebar',
	host: {
		class: 'fpa-flex fpa-flex-column fpa-overflow-hidden fpa-height-100'
	},
	imports: [RouterLink, FastSvgComponent, UnwrapSignalPipe, InputComponent],
	providers: [provideTranslocoScope(Scopes.THEME)],
	templateUrl: './sidebar.component.html',
	styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
	/**
	 * An array of menu items to be displayed in the sidebar.
	 */
	public menuItems = input.required<MenuItem[]>();
	public searchable = input(false);

	public menuItemSelected = output<MenuItem>();
	protected readonly searchLabel = translateSignal(i18nTextModules['shared-ui-theme'].Sidebar.lbl.Search);
	protected readonly searchPlaceholder = translateSignal(i18nTextModules['shared-ui-theme'].Sidebar.lbl.SearchPlaceholder);

	protected readonly searchInputId = `sidebar-search-${nextSidebarId++}`;

	protected readonly searchTerm = signal('');

	protected readonly filteredMenuItems = computed(() => {
		const searchTerm = this.searchTerm().trim().toLowerCase();

		if (!searchTerm) {
			return this.menuItems();
		}

		return this.menuItems().filter((item) => {
			const label = typeof item.label === 'string' ? item.label : item.label();

			return label.toLowerCase().includes(searchTerm);
		});
	});

	protected updateSearchTerm(event: string): void {
		this.searchTerm.set(event);
	}
}
