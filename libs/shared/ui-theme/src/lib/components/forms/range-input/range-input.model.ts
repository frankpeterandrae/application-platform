/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Signal } from '@angular/core';

export type RangeInputMode = 'single' | 'range';

export interface RangeValue {
	from: number;
	to: number;
}

export type RangeInputValue = number | RangeValue;

export interface RangeInputConfig {
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly lastStep: number;
}

export type RangeInputOrientation = 'horizontal' | 'vertical';

export type RangeHandle = 'from' | 'to';

export interface RangePointerInteraction {
	pointerId: number;
	startX: number;
	startY: number;
	offsetX: number;
	handle: RangeHandle | null;
	gesture: 'pending' | 'drag' | 'scroll';
}

export interface RangePoint {
	x: number;
	y: number;
}

export interface RangeInputContext {
	mode: Signal<RangeInputMode>;
	orientation: Signal<RangeInputOrientation>;
	min: Signal<number>;
	max: Signal<number>;
	step: Signal<number>;
	label: Signal<string | undefined>;
	fromLabel: Signal<string | undefined>;
	toLabel: Signal<string | undefined>;
	disabled: Signal<boolean>;
}
