/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input, signal } from '@angular/core';

import type { OverflowPlacement } from './overflow.model';

/**
 * Observes the rendered width of a passive overflow measurement element.
 */
@Directive({
	selector: '[themeOverflowMeasure]',
	exportAs: 'themeOverflowMeasure',
	host: {
		class: 'fpa-overflow-measure'
	}
})
export class OverflowMeasureDirective {
	private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly destroyRef = inject(DestroyRef);

	private readonly measuredWidth = signal<number | null>(null);

	/** Current border-box width in CSS pixels. */
	public readonly width = this.measuredWidth.asReadonly();

	/** Placement preference or measurement role of the element. */
	public readonly overflowPlacement = input<OverflowPlacement | 'trigger'>('auto');

	constructor() {
		afterNextRender(() => {
			this.observeWidth();
		});
	}

	private observeWidth(): void {
		const element = this.elementRef.nativeElement;

		this.measuredWidth.set(element.getBoundingClientRect().width);

		if (typeof ResizeObserver === 'undefined') {
			return;
		}

		const observer = new ResizeObserver((entries) => {
			const entry = entries.at(0);

			if (!entry) {
				return;
			}

			const width = entry.borderBoxSize[0]?.inlineSize ?? element.getBoundingClientRect().width;

			this.measuredWidth.set(width);
		});

		observer.observe(element, { box: 'border-box' });

		this.destroyRef.onDestroy(() => observer.disconnect());
	}
}
