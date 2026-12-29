/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { afterNextRender, computed, contentChildren, DestroyRef, Directive, ElementRef, inject, input, signal } from '@angular/core';

import { OverflowCalculator } from './overflow-calculator';
import { OverflowMeasureDirective } from './overflow-measure.directive';
import type { OverflowItem, OverflowResult } from './overflow.model';

/**
 * Distributes horizontal items based on their measured widths
 * and the available container width.
 */
@Directive({
	selector: '[themeOverflow]',
	exportAs: 'themeOverflow',
	host: {
		class: 'fpa-overflow',
		'[style.column-gap.px]': 'overflowGap()'
	}
})
export class OverflowDirective<T> {
	private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly destroyRef = inject(DestroyRef);

	private readonly measurements = contentChildren(OverflowMeasureDirective, { descendants: true });

	private readonly availableWidth = signal<number | null>(null);

	/** Items in their original presentation order. */
	public readonly overflowItems = input.required<readonly T[]>();

	/** Horizontal spacing between items in CSS pixels. */
	public readonly overflowGap = input(0);

	/** Items displayed directly in the container. */
	public readonly visible = computed<readonly T[]>(() => this.result()?.visible ?? []);

	/** Items assigned to the overflow area. */
	public readonly overflow = computed<readonly T[]>(() => this.result()?.overflow ?? []);

	/** Indicates whether all required measurements are available. */
	public readonly ready = computed(() => this.result() !== null);

	private readonly result = computed<OverflowResult<T> | null>(() => {
		const items = this.overflowItems();

		if (items.length === 0) {
			return {
				visible: [],
				overflow: []
			};
		}

		const availableWidth = this.availableWidth();

		if (availableWidth === null) {
			return null;
		}

		const measurements = this.measurements();

		const trigger = measurements.find((measurement) => measurement.overflowPlacement() === 'trigger');

		const triggerWidth = trigger?.width();

		if (triggerWidth === null || triggerWidth === undefined) {
			return null;
		}

		const measuredItems = this.getMeasuredItems(items, measurements);

		if (!measuredItems) {
			return null;
		}

		return OverflowCalculator.calculate(measuredItems, {
			availableWidth,
			triggerWidth,
			gap: this.overflowGap()
		});
	});

	constructor() {
		afterNextRender(() => {
			this.observeContainer();
		});
	}

	private observeContainer(): void {
		const element = this.elementRef.nativeElement;

		if (typeof ResizeObserver === 'undefined') {
			const styles = getComputedStyle(element);

			const padding = Number.parseFloat(styles.paddingLeft || '0') + Number.parseFloat(styles.paddingRight || '0');

			this.availableWidth.set(Math.max(0, element.clientWidth - padding));

			return;
		}

		const observer = new ResizeObserver((entries) => {
			const entry = entries.at(0);

			if (entry) {
				this.availableWidth.set(entry.contentRect.width);
			}
		});

		observer.observe(element);

		this.destroyRef.onDestroy(() => observer.disconnect());
	}

	private getMeasuredItems(items: readonly T[], measurements: readonly OverflowMeasureDirective[]): OverflowItem<T>[] | null {
		const itemMeasurements = measurements.filter((measurement) => measurement.overflowPlacement() !== 'trigger');

		if (items.length !== itemMeasurements.length) {
			return null;
		}

		const result: OverflowItem<T>[] = [];

		for (const [index, measurement] of itemMeasurements.entries()) {
			const width = measurement.width();
			const placement = measurement.overflowPlacement();

			if (width === null || placement === 'trigger') {
				return null;
			}

			result.push({
				value: items[index],
				width,
				placement
			});
		}

		return result;
	}
}
