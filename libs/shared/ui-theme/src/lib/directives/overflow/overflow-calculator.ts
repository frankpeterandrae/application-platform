/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { OverflowItem, OverflowLayout, OverflowResult } from './overflow.model';

/**
 * Calculates the distribution of items within a horizontal container.
 */
export class OverflowCalculator {
	private constructor() {
		/* empty */
	}

	/**
	 * Distributes items according to their dimensions and placement.
	 *
	 * @param items Measured items in their original order.
	 * @param layout Available container and trigger dimensions.
	 * @returns Visible and overflow items in their original order.
	 */
	public static calculate<T>(items: readonly OverflowItem<T>[], layout: OverflowLayout): OverflowResult<T> {
		const { availableWidth, triggerWidth, gap } = layout;

		const fullWidth = items.reduce((sum, item) => sum + item.width, 0) + Math.max(0, items.length - 1) * gap;

		if (fullWidth <= availableWidth && !items.some((item) => item.placement === 'overflow')) {
			return {
				visible: items.map((item) => item.value),
				overflow: []
			};
		}

		const preferred: number[] = [];
		const automatic: number[] = [];

		items.forEach((item, index) => {
			if (item.placement === 'preferred') {
				preferred.push(index);
			} else if (item.placement !== 'overflow') {
				automatic.push(index);
			}
		});

		const selected = new Set<number>();
		let usedWidth = triggerWidth;

		for (const index of [...preferred, ...automatic]) {
			usedWidth += gap + items[index].width;

			if (usedWidth > availableWidth) {
				break;
			}

			selected.add(index);
		}

		const visible: T[] = [];
		const overflow: T[] = [];

		items.forEach((item, index) => {
			const target = selected.has(index) ? visible : overflow;
			target.push(item.value);
		});

		return { visible, overflow };
	}
}
