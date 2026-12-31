/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { CommonModule } from '@angular/common';
import { Component, type ElementRef, input, output, viewChild } from '@angular/core';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { ButtonColorDefinition, IconDefinition } from '../../../enums';

/**
 * Renders a configurable button with optional text and icon.
 */
@Component({
	selector: 'theme-button',
	imports: [CommonModule, FastSvgComponent],
	templateUrl: './button.component.html',
	styleUrls: ['./button.base.scss', './button.variants.scss']
})
export class ButtonComponent {
	/** Event emitter for button click events. */
	public buttonClick = output();

	/** Text to be displayed on the button. */
	public buttonText = input<string>();

	/** Icon to be displayed on the button. */
	public icon = input<IconDefinition>();

	/** Color definition for the button. */
	public color = input<ButtonColorDefinition>();

	/** Flag to determine if the icon should be displayed at the end. */
	public iconEnd = input<boolean>(false);

	/** Flag to disable the button. */
	public disabled = input<boolean>(false);

	/** Optional tab index for composite widgets using roving tabindex. */
	public readonly buttonTabIndex = input<0 | -1>();

	/** Text for the Aria Label. */
	public ariaLabel = input<string | undefined>();

	/** Type of the button (submit, reset, button). */
	public type = input<'submit' | 'reset' | 'button'>('button');

	/** Optional ARIA attributes forwarded to the inner button. */
	public ariaExpanded = input<boolean | undefined>();
	public ariaHaspopup = input<string | undefined>();

	/** Expose keydown events from the inner button. */
	public keydownEvent = output<KeyboardEvent>();

	/** CSS classes for the button element. */
	public buttonClasses: string[] = [];

	/** CSS classes for the content inside the button. */
	public contentClasses: string[] = [];

	private readonly buttonElement = viewChild.required<ElementRef<HTMLButtonElement>>('buttonElement');

	/**
	 * Moves keyboard focus to the native button.
	 */
	public focus(): void {
		this.buttonElement().nativeElement.focus();
	}

	/**
	 * Emits the button click event unless the button is disabled.
	 *
	 * @returns Nothing.
	 */
	public handleClick(): void {
		if (!this.disabled()) {
			this.buttonClick.emit();
		}
	}
}
