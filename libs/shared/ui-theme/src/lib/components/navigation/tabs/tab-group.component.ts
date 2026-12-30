/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { afterRenderEffect, Component, contentChildren, effect, ElementRef, input, signal, viewChild, viewChildren } from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { IconDefinition } from '../../../enums';
import { i18nTextModules } from '../../../i18n/i18n';

import { TabComponent } from './tab.component';

/**
 * Manages projected tabs and ensures that only one tab is active.
 */
@Component({
	selector: 'theme-tab-group',
	imports: [FastSvgComponent],
	providers: [provideTranslocoScope(Scopes.THEME)],
	templateUrl: './tab-group.component.html',
	styleUrl: './tab-group.component.scss'
})
export class TabGroupComponent {
	private readonly tabButtons = viewChildren<ElementRef<HTMLButtonElement>>('tabButton');

	private readonly tabBar = viewChild.required<ElementRef<HTMLElement>>('tabBar');
	private readonly tabList = viewChild.required<ElementRef<HTMLElement>>('tabList');

	private readonly scrollLeftButton = viewChild<ElementRef<HTMLButtonElement>>('scrollLeftButton');

	private readonly scrollRightButton = viewChild<ElementRef<HTMLButtonElement>>('scrollRightButton');

	protected readonly icons = IconDefinition;

	protected readonly scrollLeftLabel = translateSignal(i18nTextModules['shared-ui-theme'].TabGroup.lbl.ScrollLeft);

	protected readonly scrollRightLabel = translateSignal(i18nTextModules['shared-ui-theme'].TabGroup.lbl.ScrollRight);

	protected readonly indicatorTransform = signal<string | null>(null);

	protected readonly hasOverflow = signal(false);
	protected readonly canScrollLeft = signal(false);
	protected readonly canScrollRight = signal(false);

	protected readonly tabs = contentChildren(TabComponent);

	/** Accessible name of the tab list. */
	public readonly ariaLabel = input<string>();

	/** IDs of the elements providing the accessible name of the tab list. */
	public readonly ariaLabelledBy = input<string>();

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

	constructor() {
		afterRenderEffect((onCleanup) => {
			const bar = this.tabBar().nativeElement;
			const list = this.tabList().nativeElement;
			const buttons = this.tabButtons();

			if (typeof ResizeObserver === 'undefined') {
				return;
			}

			const observer = new ResizeObserver(() => {
				this.updateScrollState();
				this.updateActiveTabPresentation();
			});

			observer.observe(bar);
			observer.observe(list);

			buttons.forEach((button) => {
				observer.observe(button.nativeElement);
			});

			this.updateScrollState();

			onCleanup(() => observer.disconnect());
		});

		afterRenderEffect(() => {
			this.updateActiveTabPresentation();
		});
	}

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
		this.tabButtons()[nextIndex]?.nativeElement.focus({
			preventScroll: true
		});
	}

	protected updateScrollState(): void {
		const bar = this.tabBar().nativeElement;
		const list = this.tabList().nativeElement;

		const overflow = list.scrollWidth > bar.clientWidth;
		const maxScroll = list.scrollWidth - list.clientWidth;

		const canScrollLeft = overflow && list.scrollLeft > 0.5;
		const canScrollRight = overflow && list.scrollLeft < maxScroll - 0.5;

		this.restoreScrollButtonFocus(canScrollLeft, canScrollRight);

		this.hasOverflow.set(overflow);
		this.canScrollLeft.set(canScrollLeft);
		this.canScrollRight.set(canScrollRight);
	}

	protected scrollTabs(direction: 'left' | 'right'): void {
		const list = this.tabList().nativeElement;
		const distance = list.clientWidth * 0.8;

		list.scrollBy({
			left: direction === 'left' ? -distance : distance,
			behavior: 'auto'
		});
	}

	private updateActiveTabPresentation(): void {
		const activeIndex = this.tabs().findIndex((tab) => tab.active());

		this.updateIndicator(activeIndex);

		if (activeIndex >= 0) {
			this.ensureTabVisible(activeIndex);
		}
	}

	private ensureTabVisible(index: number): void {
		const list = this.tabList().nativeElement;
		const button = this.tabButtons().at(index)?.nativeElement;

		if (!button) {
			return;
		}

		const listRect = list.getBoundingClientRect();
		const buttonRect = button.getBoundingClientRect();

		if (buttonRect.left < listRect.left || buttonRect.width > listRect.width) {
			list.scrollLeft += buttonRect.left - listRect.left;
		} else if (buttonRect.right > listRect.right) {
			list.scrollLeft += buttonRect.right - listRect.right;
		}
	}

	private restoreScrollButtonFocus(canScrollLeft: boolean, canScrollRight: boolean): void {
		const leftButton = this.scrollLeftButton()?.nativeElement;
		const rightButton = this.scrollRightButton()?.nativeElement;
		const activeElement = this.tabBar().nativeElement.ownerDocument.activeElement;

		const leftFocusLost = leftButton === activeElement && !canScrollLeft;
		const rightFocusLost = rightButton === activeElement && !canScrollRight;

		if (!leftFocusLost && !rightFocusLost) {
			return;
		}

		if (canScrollLeft) {
			leftButton?.focus({ preventScroll: true });
		} else if (canScrollRight) {
			rightButton?.focus({ preventScroll: true });
		} else {
			const activeIndex = this.tabs().findIndex((tab) => tab.active());

			this.tabButtons()[activeIndex]?.nativeElement.focus({
				preventScroll: true
			});
		}
	}

	private updateIndicator(index: number): void {
		const button = index >= 0 ? this.tabButtons().at(index)?.nativeElement : undefined;

		if (!button?.offsetWidth) {
			this.indicatorTransform.set(null);
			return;
		}

		const position = button.offsetLeft;
		const width = button.offsetWidth;

		this.indicatorTransform.set(`translateX(${position}px) scaleX(${width})`);
	}
}
