/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { beforeEach, describe, expect, it } from 'vitest';

import type { RangeInputMode, RangeInputOrientation, RangePoint } from './range-input.model';
import { RangeInputService } from './range-input.service';

describe('RangeInputService', () => {
	let service: RangeInputService;

	const mode = signal<RangeInputMode>('single');
	const orientation = signal<RangeInputOrientation>('horizontal');

	const min = signal(0);
	const max = signal(100);
	const step = signal(1);

	const label = signal<string | undefined>('Volume');
	const fromLabel = signal<string | undefined>('Minimum');
	const toLabel = signal<string | undefined>('Maximum');

	const disabled = signal(false);

	const point = (x: number): RangePoint => ({
		x,
		y: service.baseline
	});

	beforeEach(() => {
		mode.set('single');
		orientation.set('horizontal');

		min.set(0);
		max.set(100);
		step.set(1);

		label.set('Volume');
		fromLabel.set('Minimum');
		toLabel.set('Maximum');

		disabled.set(false);

		service = new RangeInputService();

		service.initialize({
			mode,
			orientation,
			min,
			max,
			step,
			label,
			fromLabel,
			toLabel,
			disabled
		});

		// 100px usable scale plus two 12px thumb radii.
		service.sliderWidth.set(124);
	});

	describe('configuration', () => {
		it('should calculate the last selectable step', () => {
			step.set(30);

			expect(service.config()).toEqual({
				min: 0,
				max: 100,
				step: 30,
				lastStep: 90
			});
		});

		it.each([
			[NaN, 100, 1],
			[0, Infinity, 1],
			[100, 0, 1],
			[100, 100, 1],
			[0, 100, 0],
			[0, 100, -1],
			[0, 100, NaN],
			[0, 100, Infinity],
			[0, 100, 101],
			[-Number.MAX_VALUE, Number.MAX_VALUE, 1],
			[0, 100, Number.MIN_VALUE],
			[0, 100, 1e-15]
		])('should reject invalid configuration (%s, %s, %s)', (minimum, maximum, increment) => {
			min.set(minimum);
			max.set(maximum);
			step.set(increment);

			expect(() => service.config()).toThrow(RangeError);
		});

		it('should require a non-empty label in single mode', () => {
			label.set(' ');

			expect(() => service.config()).toThrow('label is required in single mode');
		});

		it.each(['from', 'to'])('should require the %s label in range mode', (handle) => {
			mode.set('range');

			if (handle === 'from') {
				fromLabel.set(undefined);
			} else {
				toLabel.set(undefined);
			}

			expect(() => service.config()).toThrow('fromLabel and toLabel are required');
		});
	});

	describe('value normalization', () => {
		it.each([
			[-10, 0],
			[150, 100],
			[24.4, 24],
			[24.6, 25],
			[NaN, 0],
			[Infinity, 0]
		])('should normalize %s to %s', (value, expected) => {
			service.writeValue(value);

			expect(service.value()).toBe(expected);
		});

		it('should support negative scale values', () => {
			min.set(-50);
			max.set(50);
			step.set(5);

			service.writeValue(-17);

			expect(service.value()).toBe(-15);
		});

		it('should avoid floating-point artifacts', () => {
			max.set(1);
			step.set(0.1);

			service.writeValue(0.1 + 0.2);

			expect(service.value()).toBe(0.3);
		});

		it('should support fractional steps', () => {
			max.set(1);
			step.set(0.025);

			service.writeValue(0.374);

			expect(service.value()).toBe(0.375);
		});

		it('should respect an uneven step configuration', () => {
			step.set(30);

			service.writeValue(100);

			expect(service.value()).toBe(90);
		});

		it('should normalize values relative to the minimum', () => {
			min.set(3);
			step.set(10);

			service.writeValue(17);

			expect(service.value()).toBe(13);
		});

		it('should reset an empty single value to the minimum', () => {
			service.writeValue(50);
			service.writeValue(null);

			expect(service.value()).toBe(0);
		});

		it('should reset an empty range to the full selectable range', () => {
			mode.set('range');
			step.set(30);

			service.writeValue(undefined);

			expect(service.value()).toEqual({
				from: 0,
				to: 90
			});
		});

		it('should normalize and order reversed range boundaries', () => {
			mode.set('range');

			service.writeValue({
				from: 120,
				to: 20
			});

			expect(service.value()).toEqual({
				from: 20,
				to: 100
			});
		});

		it('should use appropriate fallbacks for invalid range boundaries', () => {
			mode.set('range');

			service.writeValue({
				from: NaN,
				to: Infinity
			});

			expect(service.value()).toEqual({
				from: 0,
				to: 100
			});
		});

		it('should normalize the displayed value when the configuration changes', () => {
			service.writeValue(80);

			max.set(50);

			expect(service.value()).toBe(50);

			max.set(100);

			expect(service.value()).toBe(80);
		});

		it('should support switching between single and range mode', () => {
			service.writeValue(40);

			mode.set('range');

			expect(service.value()).toEqual({
				from: 40,
				to: 100
			});

			service.writeValue({
				from: 25,
				to: 75
			});

			mode.set('single');

			expect(service.value()).toBe(25);
		});
	});

	describe('handle updates', () => {
		it('should update a single value without reporting duplicate changes', () => {
			service.writeValue(40);

			expect(service.updateHandle('from', 60)).toBe(60);
			expect(service.updateHandle('from', 60)).toBeUndefined();
			expect(service.value()).toBe(60);
		});

		it('should ignore the upper handle in single mode', () => {
			service.writeValue(40);

			expect(service.updateHandle('to', 60)).toBeUndefined();
			expect(service.value()).toBe(40);
		});

		it('should prevent the lower handle from crossing the upper handle', () => {
			mode.set('range');

			service.writeValue({
				from: 25,
				to: 75
			});

			expect(service.updateHandle('from', 90)).toEqual({
				from: 75,
				to: 75
			});
		});

		it('should prevent the upper handle from crossing the lower handle', () => {
			mode.set('range');

			service.writeValue({
				from: 25,
				to: 75
			});

			expect(service.updateHandle('to', 10)).toEqual({
				from: 25,
				to: 25
			});
		});

		it('should ignore invalid user input', () => {
			service.writeValue(40);

			expect(service.updateHandle('from', NaN)).toBeUndefined();
			expect(service.value()).toBe(40);
		});

		it('should prevent changes when disabled by configuration or forms', () => {
			service.writeValue(40);

			disabled.set(true);

			expect(service.updateHandle('from', 60)).toBeUndefined();

			disabled.set(false);
			service.setDisabledState(true);

			expect(service.updateHandle('from', 60)).toBeUndefined();
			expect(service.value()).toBe(40);

			service.setDisabledState(false);

			expect(service.updateHandle('from', 60)).toBe(60);
		});
	});

	describe('pointer interaction', () => {
		it('should convert horizontal and vertical coordinates into the same logical position', () => {
			const horizontalRect = new DOMRect(10, 20, 124, 76);

			const horizontalEvent = {
				clientX: 72,
				clientY: 58
			} as PointerEvent;

			expect(service.getPointerPosition(horizontalEvent, horizontalRect)).toEqual(point(62));

			orientation.set('vertical');

			const verticalRect = new DOMRect(10, 20, 76, 124);

			const verticalEvent = {
				clientX: 48,
				clientY: 82
			} as PointerEvent;

			expect(service.getPointerPosition(verticalEvent, verticalRect)).toEqual(point(62));
		});

		it('should defer track clicks until the pointer position is committed', () => {
			service.writeValue(25);

			expect(service.beginPointerInteraction(1, point(92))).toBe(true);

			expect(service.value()).toBe(25);

			expect(service.commitPointer(1, point(92))).toBe(80);

			expect(service.endPointerInteraction(1)).toBe(true);
			expect(service.activeHandle()).toBeNull();
			expect(service.getActivePointerId()).toBeUndefined();
		});

		it('should preserve the offset when dragging a handle', () => {
			service.writeValue(50);

			// Handle center is at x = 62.
			service.beginPointerInteraction(1, point(67));

			expect(service.movePointer(1, point(77), 'mouse')).toBe(60);
		});

		it('should select the nearest handle when clicking the track', () => {
			mode.set('range');

			service.writeValue({
				from: 25,
				to: 75
			});

			service.beginPointerInteraction(1, point(112));

			expect(service.activeHandle()).toBe('to');

			expect(service.commitPointer(1, point(112))).toEqual({
				from: 25,
				to: 100
			});
		});

		it.each([
			[42, 'from', { from: 30, to: 50 }],
			[82, 'to', { from: 50, to: 70 }]
		] as const)('should separate overlapping handles towards x = %s', (position, handle, expected) => {
			mode.set('range');

			service.writeValue({
				from: 50,
				to: 50
			});

			service.beginPointerInteraction(1, point(62));

			expect(service.activeHandle()).toBeNull();

			expect(service.movePointer(1, point(63), 'touch')).toBeUndefined();

			expect(service.movePointer(1, point(position), 'touch')).toEqual(expected);

			expect(service.activeHandle()).toBe(handle);
		});

		it.each([
			[0, 12, 32, { from: 0, to: 20 }],
			[100, 112, 92, { from: 80, to: 100 }]
		] as const)('should separate overlapping handles at boundary %s', (value, start, end, expected) => {
			mode.set('range');

			service.writeValue({
				from: value,
				to: value
			});

			service.beginPointerInteraction(1, point(start));

			expect(service.movePointer(1, point(end), 'touch')).toEqual(expected);
		});

		it('should retain the selected handle throughout dragging', () => {
			mode.set('range');

			service.writeValue({
				from: 25,
				to: 75
			});

			service.beginPointerInteraction(1, point(37));

			service.movePointer(1, point(100), 'mouse');

			expect(service.activeHandle()).toBe('from');

			expect(service.movePointer(1, point(52), 'mouse')).toEqual({
				from: 40,
				to: 75
			});
		});

		it('should ignore additional pointers', () => {
			service.writeValue(50);

			service.beginPointerInteraction(1, point(62));

			expect(service.beginPointerInteraction(2, point(82))).toBe(false);

			expect(service.movePointer(2, point(82), 'touch')).toBeUndefined();

			expect(service.endPointerInteraction(2)).toBe(false);
			expect(service.getActivePointerId()).toBe(1);
			expect(service.value()).toBe(50);
		});

		it('should not commit a cancelled track click', () => {
			service.writeValue(25);

			service.beginPointerInteraction(1, point(92));
			service.endPointerInteraction(1);

			expect(service.value()).toBe(25);
			expect(service.activeHandle()).toBeNull();
		});

		it('should reject pointer interaction when disabled', () => {
			disabled.set(true);

			expect(service.beginPointerInteraction(1, point(62))).toBe(false);
		});

		it('should reject pointer interaction without a usable track', () => {
			service.sliderWidth.set(24);

			expect(service.beginPointerInteraction(1, point(12))).toBe(false);
		});

		it('should ignore touch movement across the slider axis', () => {
			service.writeValue(25);

			service.beginPointerInteraction(1, point(92));

			const scrollPoint = {
				x: 94,
				y: service.baseline + 30
			};

			expect(service.movePointer(1, scrollPoint, 'touch')).toBeUndefined();

			expect(service.commitPointer(1, scrollPoint, 'touch')).toBeUndefined();

			expect(service.value()).toBe(25);
		});

		it('should not turn a scroll gesture into a drag', () => {
			service.writeValue(50);

			service.beginPointerInteraction(1, point(62));

			service.movePointer(
				1,
				{
					x: 63,
					y: service.baseline + 20
				},
				'touch'
			);

			expect(service.movePointer(1, point(92), 'touch')).toBeUndefined();

			expect(service.value()).toBe(50);
		});

		it('should ignore minor touch movement before dragging', () => {
			service.writeValue(50);

			service.beginPointerInteraction(1, point(62));

			expect(service.movePointer(1, point(63), 'touch')).toBeUndefined();

			expect(service.value()).toBe(50);

			expect(service.movePointer(1, point(82), 'touch')).toBe(70);
		});

		it('should support tapping the track on a touch device', () => {
			service.writeValue(25);

			service.beginPointerInteraction(1, point(92));

			expect(service.value()).toBe(25);

			expect(service.commitPointer(1, point(92), 'touch')).toBe(80);
		});
	});

	describe('geometry and visual state', () => {
		it('should calculate handle centers on the shared scale', () => {
			mode.set('range');

			service.writeValue({
				from: 25,
				to: 75
			});

			expect(service.handleCenters()).toEqual([37, 87]);
		});

		it('should generate valid SVG paths for overlapping handles', () => {
			mode.set('range');

			service.writeValue({
				from: 50,
				to: 50
			});

			const path = service.trackPath();

			expect(path).toMatch(/^M /);
			expect(path).not.toMatch(/NaN|Infinity/);

			expect(service.upperClipPath()).toMatch(/Z$/);
		});

		it('should generate the exact selection path for high contrast', () => {
			mode.set('range');

			service.writeValue({
				from: 25,
				to: 75
			});

			const path = service.highContrastSelectionPath();

			expect(path).toMatch(/^M 37 /);
			expect(path).toMatch(/L 87 [\d.]+$/);
		});

		it('should generate ordered and bounded gradient stops', () => {
			mode.set('range');
			service.sliderWidth.set(512);

			service.writeValue({
				from: 25,
				to: 75
			});

			const stops = service.gradientStops();
			const offsets = stops.map((stop) => stop.offset);

			expect(stops).toHaveLength(4);

			expect(offsets).toEqual([...offsets].sort((a, b) => a - b));

			expect(offsets.every((offset) => offset >= 0 && offset <= 100)).toBe(true);

			expect(stops.map((stop) => stop.opacity)).toEqual([0, 1, 1, 0]);
		});

		it('should omit geometry when the slider has no width', () => {
			service.sliderWidth.set(0);

			expect(service.trackPath()).toBe('');
			expect(service.upperClipPath()).toBe('');
			expect(service.gradientStops()).toEqual([]);
		});

		it('should only activate hover near a handle', () => {
			service.writeValue(50);

			service.updateHoveredHandle(point(62));

			expect(service.hoveredHandle()).toBe('from');

			service.updateHoveredHandle(point(100));

			expect(service.hoveredHandle()).toBeNull();
		});

		it('should prioritize active, hovered and focused handles', () => {
			mode.set('range');

			service.focusedHandle.set('from');

			expect(service.highlightedHandle()).toBe('from');

			service.hoveredHandle.set('to');

			expect(service.highlightedHandle()).toBe('to');

			service.activeHandle.set('from');

			expect(service.highlightedHandle()).toBe('from');

			disabled.set(true);

			expect(service.highlightedHandle()).toBeNull();
		});
	});
});
