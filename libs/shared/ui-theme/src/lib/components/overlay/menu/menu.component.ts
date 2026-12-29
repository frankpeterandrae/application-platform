/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { InteractivityChecker } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, type ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import {
	afterNextRender,
	afterRenderEffect,
	Component,
	contentChildren,
	ElementRef,
	inject,
	Injector,
	input,
	output,
	signal,
	viewChild
} from '@angular/core';

import { MENU_ITEM_ELEMENT } from './menu-item.token';
/**
 * Displays projected navigation links and actions in a connected overlay.
 */
@Component({
	selector: 'theme-menu',
	imports: [OverlayModule],
	templateUrl: './menu.component.html',
	styleUrl: './menu.component.scss'
})
export class MenuComponent {
	private readonly interactivityChecker = inject(InteractivityChecker);
	private readonly injector = inject(Injector);

	/** Accessible label of the menu trigger. */
	public readonly label = input.required<string>();

	/** Emitted when an open menu is closed. */
	public readonly closed = output<void>();

	private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

	private readonly isOpen = signal(false);

	private readonly overlay = viewChild.required(CdkConnectedOverlay);

	private readonly menuItems = contentChildren(MENU_ITEM_ELEMENT, {
		descendants: true
	});

	private previousItems: HTMLElement[] = [];

	private focusedItem: HTMLElement | null = null;

	protected readonly open = this.isOpen.asReadonly();

	protected readonly positions: ConnectedPosition[] = [
		{
			originX: 'start',
			originY: 'bottom',
			overlayX: 'start',
			overlayY: 'top',
			offsetY: 4
		},
		{
			originX: 'end',
			originY: 'bottom',
			overlayX: 'end',
			overlayY: 'top',
			offsetY: 4
		},
		{
			originX: 'start',
			originY: 'top',
			overlayX: 'start',
			overlayY: 'bottom',
			offsetY: -4
		},
		{
			originX: 'end',
			originY: 'top',
			overlayX: 'end',
			overlayY: 'bottom',
			offsetY: -4
		}
	];

	constructor() {
		afterRenderEffect(() => {
			const items = this.menuItems().map((item) => item.nativeElement);
			const open = this.open();

			if (open) {
				this.restoreItemFocus(items);
			}

			this.previousItems = items;
		});
	}

	protected onPanelFocusIn(event: FocusEvent): void {
		const target = event.target;

		this.focusedItem = target instanceof HTMLElement && this.menuItems().some((item) => item.nativeElement === target) ? target : null;
	}

	protected toggle(): void {
		if (this.open()) {
			this.close();
			return;
		}

		this.isOpen.set(true);

		afterNextRender(
			() => {
				if (this.open()) {
					this.focusFirstItem();
				}
			},
			{ injector: this.injector }
		);
	}

	/**
	 * Closes the menu and optionally restores focus to its trigger.
	 *
	 * @param restoreFocus Whether to restore focus to the trigger.
	 */
	public close(restoreFocus = false): void {
		if (!this.isOpen()) {
			return;
		}

		this.focusedItem = null;
		this.isOpen.set(false);

		if (restoreFocus) {
			this.trigger().nativeElement.focus();
		}

		this.closed.emit();
	}

	protected onOutsideClick(event: MouseEvent): void {
		if (event.composedPath().includes(this.trigger().nativeElement)) {
			return;
		}

		this.close();
	}

	protected onOverlayKeydown(event: KeyboardEvent): void {
		switch (event.key) {
			case 'Escape':
				event.preventDefault();
				event.stopPropagation();
				this.close(true);
				break;

			case 'Tab':
				this.handleTabNavigation(event);
				break;
		}
	}

	private getTabbableElements(): HTMLElement[] {
		const panel = this.overlay().overlayRef.overlayElement;

		return Array.from(panel.querySelectorAll<HTMLElement>('button, a[href], [tabindex]')).filter((element) =>
			this.interactivityChecker.isTabbable(element)
		);
	}

	private focusFirstItem(): void {
		const elements = this.getTabbableElements();

		if (elements.length === 0) {
			this.trigger().nativeElement.focus();
			return;
		}

		elements[0].focus();
	}

	private handleTabNavigation(event: KeyboardEvent): void {
		const elements = this.getTabbableElements();

		if (elements.length === 0) {
			this.close();
			return;
		}

		const first = elements[0];
		const last = elements.at(-1);

		if (event.shiftKey && event.target === first) {
			event.preventDefault();
			this.close(true);
			return;
		}

		if (!event.shiftKey && event.target === last) {
			this.close(true);
		}
	}

	private restoreItemFocus(items: HTMLElement[]): void {
		const focusedItem = this.focusedItem;

		if (!focusedItem || items.includes(focusedItem)) {
			return;
		}

		const document = focusedItem.ownerDocument;
		const previousIndex = this.previousItems.indexOf(focusedItem);

		this.focusedItem = null;

		if (previousIndex < 0 || document.activeElement !== document.body) {
			return;
		}

		const nextItem = items.slice(previousIndex).find((item) => this.interactivityChecker.isTabbable(item));

		const previousItem = items
			.slice(0, previousIndex)
			.reverse()
			.find((item) => this.interactivityChecker.isTabbable(item));

		const target = nextItem ?? previousItem;

		if (target) {
			target.focus();
			return;
		}

		this.close(true);
	}
}
