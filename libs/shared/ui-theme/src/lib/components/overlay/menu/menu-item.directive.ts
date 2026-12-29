/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Directive, ElementRef, inject, input } from '@angular/core';

import { MENU_ITEM_ELEMENT } from './menu-item.token';
import { MenuComponent } from './menu.component';

/**
 * Marks a native link or button as a selectable menu item.
 */
@Directive({
	selector: 'button[themeMenuItem], a[themeMenuItem]',
	providers: [
		{
			provide: MENU_ITEM_ELEMENT,
			useFactory: (): ElementRef<HTMLElement> => inject(ElementRef<HTMLElement>)
		}
	],
	host: {
		class: 'fpa-menu-item',
		'(click)': 'onClick()'
	}
})
export class MenuItemDirective {
	private readonly menu = inject(MenuComponent);

	private readonly elementRef = inject<ElementRef<HTMLButtonElement | HTMLAnchorElement>>(ElementRef);

	/** Whether activating the item closes the surrounding menu. */
	public readonly closeOnClick = input(true);

	protected onClick(): void {
		if (!this.closeOnClick()) {
			return;
		}

		const element = this.elementRef.nativeElement;

		this.menu.close(element.ownerDocument.activeElement === element);
	}
}
