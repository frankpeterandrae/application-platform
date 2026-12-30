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
	templateUrl: './tab.component.html',
	styleUrl: './tab.component.scss'
})
export class TabComponent {
	private static nextId = 0;

	private readonly generatedId = TabComponent.nextId++;

	/** Unique identifier of the tab button. */
	public readonly tabId = `theme-tab-${this.generatedId}`;

	/** Unique identifier of the associated tab panel. */
	public readonly panelId = `theme-tab-panel-${this.generatedId}`;

	/** Tab label shown in the tab header. */
	public readonly label = input.required<string>();

	/** Whether this tab is currently active. */
	public readonly active = signal(false);
}
