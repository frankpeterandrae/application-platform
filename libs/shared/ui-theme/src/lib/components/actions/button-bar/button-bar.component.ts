/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, input, signal, viewChild, viewChildren } from '@angular/core';

import { OverflowMeasureDirective } from '../../../directives/overflow/overflow-measure.directive';
import type { ButtonConfigModel } from '../../../model';
import { ElementWidthObserver } from '../../../utils/element-width-observer';
import { ButtonComponent } from '../button/button.component';
/**
 * Renders a collection of configured buttons.
 */
@Component({
	selector: 'theme-button-bar',
	imports: [ButtonComponent, OverflowMeasureDirective],
	templateUrl: './button-bar.component.html',
	styleUrl: './button-bar.component.scss'
})
export class ButtonBarComponent {
	/** Ordered collection of button configurations. */
	public readonly buttons = input.required<ButtonConfigModel[]>();

	/** Visual appearance of the button collection. */
	public readonly appearance = input<'grouped' | 'separated'>('separated');

	/** Horizontal alignment of the button collection within its container. */
	public readonly alignment = input<'start' | 'center' | 'end' | 'stretch'>('end');

	/** Layout direction of the button collection. */
	public readonly orientation = input<'horizontal' | 'vertical'>('horizontal');

	/** Semantic role and keyboard interaction model. */
	public readonly mode = input<'group' | 'toolbar'>('group');

	/** Accessible name of the button collection. */
	public readonly ariaLabel = input<string>();

	private readonly availableWidth = ElementWidthObserver.observe('content-box');

	private readonly measurement = viewChild(OverflowMeasureDirective);

	private readonly visibleButtons = viewChildren<ButtonComponent>('visibleButton');

	private readonly focusedIndex = signal(0);

	/** Indices of all enabled buttons in presentation order. */
	private readonly enabledIndices = computed(() => this.buttons().flatMap((button, index) => (button.disabled ? [] : [index])));

	/** Resolves the current tab stop to an enabled button. */
	private readonly activeIndex = computed(() => {
		const enabledIndices = this.enabledIndices();
		const focusedIndex = this.focusedIndex();

		return enabledIndices.includes(focusedIndex) ? focusedIndex : (enabledIndices.at(0) ?? -1);
	});

	/** Indicates whether the horizontal layout needs to be measured. */
	protected readonly shouldMeasure = computed(
		() => this.appearance() === 'grouped' && this.orientation() === 'horizontal' && this.buttons().length > 1
	);

	/** Resolves the orientation based on the available horizontal space. */
	protected readonly effectiveOrientation = computed<'horizontal' | 'vertical'>(() => {
		if (!this.shouldMeasure()) {
			return this.orientation();
		}

		const availableWidth = this.availableWidth();
		const requiredWidth = this.measurement()?.width();

		if (availableWidth === null || requiredWidth === null || requiredWidth === undefined) {
			return this.orientation();
		}

		return requiredWidth > availableWidth ? 'vertical' : 'horizontal';
	});

	/**
	 * Returns the native tab index for the current interaction mode.
	 */
	protected getButtonTabIndex(index: number): 0 | -1 | undefined {
		if (this.mode() !== 'toolbar') {
			return undefined;
		}

		return this.activeIndex() === index ? 0 : -1;
	}

	/**
	 * Remembers the focused button for subsequent keyboard navigation.
	 */
	protected onButtonFocus(index: number): void {
		if (this.mode() === 'toolbar') {
			this.focusedIndex.set(index);
		}
	}

	/**
	 * Handles keyboard navigation within the toolbar.
	 */
	protected onButtonKeydown(event: KeyboardEvent, index: number): void {
		if (this.mode() !== 'toolbar' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
			return;
		}

		const targetIndex = this.getNavigationTarget(event.key, index);

		if (targetIndex === undefined) {
			return;
		}

		event.preventDefault();
		this.visibleButtons().at(targetIndex)?.focus();
	}

	private getNavigationTarget(key: string, index: number): number | undefined {
		const enabledIndices = this.enabledIndices();
		const position = enabledIndices.indexOf(index);

		if (position === -1) {
			return undefined;
		}

		const horizontal = this.effectiveOrientation() === 'horizontal';
		const previousKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
		const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';

		switch (key) {
			case 'Home':
				return enabledIndices.at(0);
			case 'End':
				return enabledIndices.at(-1);
			case previousKey:
				return enabledIndices.at(position - 1);
			case nextKey:
				return enabledIndices.at((position + 1) % enabledIndices.length);
			default:
				return undefined;
		}
	}
}
