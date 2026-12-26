/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { HexColor, Paint } from '@application-platform/shared-paint';

/** A paint entry in the exported asset. Unplaced paints have null coordinates. */
export interface Color {
	readonly name: string;
	readonly alternativeNames: readonly string[];
	readonly type: ColorTypeCode;
	readonly mainColor: HexColor;
	readonly secondaryColor?: HexColor;
	readonly wave?: string;
	readonly sku: string;
	readonly barcode?: string;
	readonly row?: number | null;
	readonly column?: number | null;
}

export interface RackColor extends Color {
	readonly searchTerms: readonly string[];
	readonly paint: Paint<'two-thin-coats'>;
}

export type ColorTypeCode = 'M' | 'S' | 'H' | 'ME' | 'W' | 'G' | 'E' | 'B' | 'I' | 'DA' | 'S-ME' | 'M-ME' | 'H-ME';
