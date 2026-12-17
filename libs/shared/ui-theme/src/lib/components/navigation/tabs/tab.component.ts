/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input, signal } from '@angular/core';

/**
 * Displays the content of a single tab when active.
 */
@Component({
	selector: 'theme-tab',
	imports: [],
	templateUrl: './tab.component.html'
})
export class TabComponent {
	/** Tab label shown in the tab header. */
	public readonly label = input.required<string>();

	/** Whether this tab is currently active. */
	public readonly active = signal(false);
}
