/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, contentChildren, effect, ElementRef, viewChildren } from '@angular/core';

import { CardComponent } from '../../layout/card/card.component';

import { TabComponent } from './tab.component';

/**
 * Manages projected tabs and ensures that only one tab is active.
 */
@Component({
	selector: 'theme-tab-group',
	imports: [CardComponent],
	templateUrl: './tab-group.component.html'
})
export class TabGroupComponent {
	protected readonly tabs = contentChildren(TabComponent);

	private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

	private readonly initializeActiveTab = effect(() => {
		const allTabs = this.tabs();

		if (!allTabs.length) {
			return;
		}

		const activeTabs = allTabs.filter((tab) => tab.active());

		if (activeTabs.length !== 1) {
			this.selectTab(activeTabs[0] ?? allTabs[0]);
		}
	});

	protected selectTab(tab: TabComponent): void {
		this.tabs().forEach((currentTab) => {
			currentTab.active.set(currentTab === tab);
		});
	}

	protected navigateTabs(event: KeyboardEvent, currentIndex: number): void {
		const tabs = this.tabs();
		const count = tabs.length;

		if (!count) {
			return;
		}

		let nextIndex: number;

		switch (event.key) {
			case ' ':
				nextIndex = currentIndex;
				break;

			case 'ArrowRight':
				nextIndex = (currentIndex + 1) % count;
				break;

			case 'ArrowLeft':
				nextIndex = (currentIndex - 1 + count) % count;
				break;

			case 'Home':
				nextIndex = 0;
				break;

			case 'End':
				nextIndex = count - 1;
				break;

			default:
				return;
		}

		event.preventDefault();

		this.selectTab(tabs[nextIndex]);
		this.tabButtons()[nextIndex]?.nativeElement.focus();
	}
}
