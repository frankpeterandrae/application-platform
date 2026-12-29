/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import {
	afterRenderEffect,
	Component,
	computed,
	ElementRef,
	inject,
	input,
	signal,
	untracked,
	viewChild,
	viewChildren,
	type Signal
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, isActive, Router, RouterLink } from '@angular/router';
import { Scopes } from '@application-platform/shared-angular';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import { map } from 'rxjs';

import { OverflowMeasureDirective } from '../../../directives/overflow/overflow-measure.directive';
import { OverflowDirective } from '../../../directives/overflow/overflow.directive';
import { IconDefinition } from '../../../enums';
import { i18nTextModules } from '../../../i18n/i18n';
import type { TopNavbarItem } from '../../../model';
import { MenuItemDirective } from '../../overlay/menu/menu-item.directive';
import { MenuComponent } from '../../overlay/menu/menu.component';

/** Describes a navigation item with its reactive presentation state. */
interface NavigationItem extends TopNavbarItem {
	readonly active: Signal<boolean>;
	readonly displayLabel: Signal<string>;
	readonly children?: NavigationItem[];
}

/**
 * Displays responsive navigation links and hierarchical navigation groups.
 */
@Component({
	selector: 'theme-topnavbar',
	imports: [
		NgTemplateOutlet,
		RouterLink,
		MenuComponent,
		MenuItemDirective,
		OverflowDirective,
		OverflowMeasureDirective,
		FastSvgComponent
	],
	providers: [provideTranslocoScope(Scopes.THEME)],
	templateUrl: './top-navbar.component.html',
	styleUrl: './top-navbar.component.scss'
})
export class TopNavbarComponent {
	private readonly router = inject(Router);
	private readonly activatedRoute = inject(ActivatedRoute);

	private readonly breakpointObserver = inject(BreakpointObserver);

	private readonly navigationEntries = viewChildren<unknown, ElementRef<HTMLElement>>('navigationEntry', { read: ElementRef });

	private readonly navigationMenus = viewChildren(MenuComponent);

	private readonly overflowLayout = viewChild.required<OverflowDirective<NavigationItem>>('layout');

	private previousDistribution: string | null = null;

	private focusedMenu: MenuComponent | null = null;

	private focusedNavigationElement: HTMLElement | null = null;

	/** Matches viewports below the shared theme's sm breakpoint. */
	protected readonly isMobile = toSignal(this.breakpointObserver.observe('(width < 40rem)').pipe(map((state) => state.matches)), {
		initialValue: false
	});

	/**
	 * Top-level navigation items in their original presentation order.
	 */
	public readonly menuItems = input.required<readonly TopNavbarItem[]>();
	/** Navigation items with reactive route states. */
	protected readonly navigationItems = computed(() => this.menuItems().map((item) => this.createNavigationItem(item)));

	protected readonly expandedItems = signal<ReadonlySet<string>>(new Set());

	protected readonly icons = IconDefinition;

	protected readonly navigationLabel = translateSignal(i18nTextModules['shared-ui-theme'].TopNavbar.lbl.Navigation);

	constructor() {
		afterRenderEffect(() => {
			const entries = this.navigationEntries().map((entry) => entry.nativeElement);

			const menus = this.navigationMenus();
			const layout = this.overflowLayout();

			if (!layout.ready()) {
				return;
			}

			const distribution = JSON.stringify([layout.visible().map((item) => item.id), layout.overflow().map((item) => item.id)]);

			const distributionChanged = this.previousDistribution !== null && this.previousDistribution !== distribution;

			this.previousDistribution = distribution;

			untracked(() => {
				if (distributionChanged) {
					this.closeMenusAfterRedistribution(menus);
				}

				this.restoreNavigationFocus(entries);
			});
		});
	}

	protected onNavigationFocusIn(event: FocusEvent): void {
		const target = event.target;

		this.focusedNavigationElement = target instanceof HTMLElement ? target : null;
	}

	protected onNavigationFocusOut(event: FocusEvent): void {
		const target = event.target;

		if (!(target instanceof HTMLElement)) {
			return;
		}

		if (event.relatedTarget instanceof Node) {
			this.clearNavigationFocus();
			return;
		}

		queueMicrotask(() => {
			if (target.isConnected && target.ownerDocument.activeElement !== target && this.focusedNavigationElement === target) {
				this.clearNavigationFocus();
			}
		});
	}

	protected toggleNavigation(id: string): void {
		this.expandedItems.update((current) => {
			const expanded = new Set(current);

			if (expanded.has(id)) {
				expanded.delete(id);
			} else {
				expanded.add(id);
			}

			return expanded;
		});
	}

	protected resetDropdowns(): void {
		this.expandedItems.set(new Set());
	}

	protected hasActiveItem(items: readonly NavigationItem[]): boolean {
		return items.some((item) => item.active());
	}

	protected onMenuItemFocus(event: FocusEvent, menu: MenuComponent): void {
		const target = event.target;

		if (target instanceof HTMLElement) {
			this.focusedMenu = menu;
			this.focusedNavigationElement = target;
		}
	}

	protected collapseNavigationGroup(event: KeyboardEvent, id: string, trigger: HTMLButtonElement): void {
		if (!this.expandedItems().has(id)) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		this.expandedItems.update((current) => {
			const expanded = new Set(current);

			expanded.delete(id);

			return expanded;
		});

		trigger.focus();
	}

	private createNavigationItem(item: TopNavbarItem): NavigationItem {
		const children = item.children?.map((child) => this.createNavigationItem(child));

		const routeActive = item.route
			? isActive(
					this.router.createUrlTree([item.route], {
						relativeTo: this.activatedRoute
					}),
					this.router,
					{
						paths: children?.length && item.route !== '/' ? 'subset' : 'exact',
						queryParams: 'ignored',
						matrixParams: 'ignored',
						fragment: 'ignored'
					}
				)
			: undefined;

		return {
			...item,
			children,
			displayLabel: computed(() => (typeof item.label === 'function' ? item.label() : item.label)),
			active: computed(() => Boolean(routeActive?.() || children?.some((child) => child.active())))
		};
	}

	private restoreNavigationFocus(entries: readonly HTMLElement[]): void {
		const focusedElement = this.focusedNavigationElement;

		if (!focusedElement || focusedElement.isConnected) {
			return;
		}

		const document = focusedElement.ownerDocument;

		this.clearNavigationFocus();

		if (document.activeElement !== document.body) {
			return;
		}

		const overflow = entries.find((entry) => entry.classList.contains('navigation-overflow'));

		this.focusNavigationEntry(overflow ?? entries[0]);
	}

	private focusNavigationEntry(entry: HTMLElement | undefined): void {
		if (!entry) {
			return;
		}

		if (entry instanceof HTMLAnchorElement) {
			entry.focus();
			return;
		}

		entry.querySelector<HTMLButtonElement>('button')?.focus();
	}

	private clearNavigationFocus(): void {
		this.focusedNavigationElement = null;
		this.focusedMenu = null;
	}

	private closeMenusAfterRedistribution(menus: readonly MenuComponent[]): void {
		const focusedMenu = this.focusedMenu;
		const focusedElement = this.focusedNavigationElement;

		const restoreFocus =
			focusedElement !== null &&
			(focusedElement.ownerDocument.activeElement === focusedElement ||
				(!focusedElement.isConnected && focusedElement.ownerDocument.activeElement === focusedElement.ownerDocument.body));

		for (const menu of menus) {
			menu.close(restoreFocus && menu === focusedMenu);
		}

		this.resetDropdowns();
	}
}
