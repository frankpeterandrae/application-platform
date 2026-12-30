/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { afterNextRender, DestroyRef, ElementRef, inject, signal, type Signal } from '@angular/core';

type MeasurementBox = 'content-box' | 'border-box';

/**
 * Observes the width of the current host element.
 */
export class ElementWidthObserver {
	/**
	 * Returns the measured width in CSS pixels.
	 * Must be called within an Angular injection context.
	 */
	public static observe(box: MeasurementBox): Signal<number | null> {
		const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
		const destroyRef = inject(DestroyRef);
		const width = signal<number | null>(null);

		afterNextRender(() => {
			if (typeof ResizeObserver === 'undefined') {
				width.set(ElementWidthObserver.measure(element, box));

				return;
			}

			if (box === 'border-box') {
				width.set(element.getBoundingClientRect().width);
			}

			const observer = new ResizeObserver((entries) => {
				const entry = entries.at(0);

				if (!entry) {
					return;
				}

				width.set(ElementWidthObserver.getObservedWidth(element, entry, box));
			});

			observer.observe(element, { box });

			destroyRef.onDestroy(() => observer.disconnect());
		});

		return width.asReadonly();
	}

	private static measure(element: HTMLElement, box: MeasurementBox): number {
		if (box === 'border-box') {
			return element.getBoundingClientRect().width;
		}

		const styles = getComputedStyle(element);

		const padding = Number.parseFloat(styles.paddingLeft || '0') + Number.parseFloat(styles.paddingRight || '0');

		return Math.max(0, element.clientWidth - padding);
	}

	private static getObservedWidth(element: HTMLElement, entry: ResizeObserverEntry, box: MeasurementBox): number {
		if (box === 'content-box') {
			return entry.contentRect.width;
		}

		return entry.borderBoxSize[0]?.inlineSize ?? element.getBoundingClientRect().width;
	}
}
