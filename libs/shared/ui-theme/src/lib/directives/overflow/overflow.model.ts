/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

/** Determines the placement preference of an overflow item. */
export type OverflowPlacement = 'auto' | 'preferred' | 'overflow';

/** Describes a measured item and its placement preference. */
export interface OverflowItem<T> {
	readonly value: T;
	readonly width: number;
	readonly placement?: OverflowPlacement;
}

/** Describes the available horizontal layout dimensions in pixels. */
export interface OverflowLayout {
	readonly availableWidth: number;
	readonly triggerWidth: number;
	readonly gap: number;
}

/** Contains the items assigned to each presentation area. */
export interface OverflowResult<T> {
	readonly visible: readonly T[];
	readonly overflow: readonly T[];
}
