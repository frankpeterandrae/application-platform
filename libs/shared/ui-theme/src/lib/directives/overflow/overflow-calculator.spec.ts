/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import { OverflowCalculator } from './overflow-calculator';
import type { OverflowItem, OverflowLayout } from './overflow.model';

describe('OverflowCalculator', () => {
	const items: OverflowItem<number>[] = Array.from({ length: 8 }, (_, index) => ({
		value: index + 1,
		width: 80
	}));

	const layout: OverflowLayout = {
		availableWidth: 484,
		triggerWidth: 44,
		gap: 8
	};

	it('should handle empty item collections', () => {
		expect(OverflowCalculator.calculate([], layout)).toEqual({
			visible: [],
			overflow: []
		});
	});

	it('should distribute eight items according to available space', () => {
		expect(OverflowCalculator.calculate(items, layout)).toEqual({
			visible: [1, 2, 3, 4, 5],
			overflow: [6, 7, 8]
		});
	});

	it('should move an item into overflow when available space decreases', () => {
		const result = OverflowCalculator.calculate(items, {
			...layout,
			availableWidth: 483
		});

		expect(result).toEqual({
			visible: [1, 2, 3, 4],
			overflow: [5, 6, 7, 8]
		});
	});

	it('should restore items when available space increases', () => {
		const result = OverflowCalculator.calculate(items, {
			...layout,
			availableWidth: 572
		});

		expect(result).toEqual({
			visible: [1, 2, 3, 4, 5, 6],
			overflow: [7, 8]
		});
	});

	it('should not reserve trigger space when all items fit exactly', () => {
		const result = OverflowCalculator.calculate(items, {
			...layout,
			availableWidth: 696
		});

		expect(result).toEqual({
			visible: [1, 2, 3, 4, 5, 6, 7, 8],
			overflow: []
		});
	});

	it('should move all items into overflow when only the trigger fits', () => {
		const result = OverflowCalculator.calculate(items, {
			...layout,
			availableWidth: 44
		});

		expect(result).toEqual({
			visible: [],
			overflow: [1, 2, 3, 4, 5, 6, 7, 8]
		});
	});

	it('should handle containers smaller than the trigger', () => {
		const result = OverflowCalculator.calculate(items, {
			...layout,
			availableWidth: 20
		});

		expect(result.visible).toEqual([]);
		expect(result.overflow).toHaveLength(8);
	});

	it('should respect permanently overflowed items', () => {
		const entries: OverflowItem<number>[] = [
			{ value: 1, width: 80 },
			{ value: 2, width: 80, placement: 'overflow' },
			{ value: 3, width: 80 }
		];

		expect(OverflowCalculator.calculate(entries, layout)).toEqual({
			visible: [1, 3],
			overflow: [2]
		});
	});

	it('should prioritize preferred items while preserving their order', () => {
		const entries: OverflowItem<number>[] = [
			{ value: 1, width: 80 },
			{ value: 2, width: 80 },
			{ value: 3, width: 80, placement: 'preferred' },
			{ value: 4, width: 80 }
		];

		const result = OverflowCalculator.calculate(entries, {
			...layout,
			availableWidth: 220
		});

		expect(result).toEqual({
			visible: [1, 3],
			overflow: [2, 4]
		});
	});

	it('should overflow preferred items when necessary', () => {
		const entries: OverflowItem<number>[] = [
			{ value: 1, width: 80, placement: 'preferred' },
			{ value: 2, width: 80, placement: 'preferred' },
			{ value: 3, width: 80 }
		];

		const result = OverflowCalculator.calculate(entries, {
			...layout,
			availableWidth: 132
		});

		expect(result).toEqual({
			visible: [1],
			overflow: [2, 3]
		});
	});

	it('should handle different item widths without filling gaps', () => {
		const entries: OverflowItem<number>[] = [
			{ value: 1, width: 80 },
			{ value: 2, width: 200 },
			{ value: 3, width: 40 }
		];

		const result = OverflowCalculator.calculate(entries, {
			...layout,
			availableWidth: 200
		});

		expect(result).toEqual({
			visible: [1],
			overflow: [2, 3]
		});
	});

	it('should support layouts without gaps', () => {
		const result = OverflowCalculator.calculate(items, {
			...layout,
			availableWidth: 444,
			gap: 0
		});

		expect(result).toEqual({
			visible: [1, 2, 3, 4, 5],
			overflow: [6, 7, 8]
		});
	});

	it('should preserve fractional widths', () => {
		const entries: OverflowItem<number>[] = [
			{ value: 1, width: 80.5 },
			{ value: 2, width: 80.5 }
		];

		const result = OverflowCalculator.calculate(entries, {
			...layout,
			availableWidth: 168.5
		});

		expect(result).toEqual({
			visible: [1],
			overflow: [2]
		});
	});

	it('should produce stable results for unchanged dimensions', () => {
		const first = OverflowCalculator.calculate(items, layout);
		const second = OverflowCalculator.calculate(items, layout);

		expect(second).toEqual(first);
	});

	it('should preserve the original item references', () => {
		const first = { id: 'home' };
		const second = { id: 'settings' };

		const result = OverflowCalculator.calculate(
			[
				{ value: first, width: 80 },
				{ value: second, width: 80, placement: 'overflow' }
			],
			layout
		);

		expect(result.visible[0]).toBe(first);
		expect(result.overflow[0]).toBe(second);
	});
});
