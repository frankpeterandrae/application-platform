/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint, PaintId, PaintSourceDefinition } from '../model/paint.model';

/**
 * Maps paint SKUs to fully identified paints of a specific brand.
 */
export type PaintCollection<B extends string, D extends Record<string, PaintSourceDefinition>> = {
	readonly [S in keyof D & string]: Paint<B, S, D[S]>;
};

type MutablePaintCollection<B extends string, D extends Record<string, PaintSourceDefinition>> = {
	[S in keyof D & string]: Paint<B, S, D[S]>;
};

interface PaintReference {
	readonly id: PaintId;
}

/**
 * Defines a paint match containing at least two paint references.
 */
export type PaintMatchDefinition = readonly [PaintReference, PaintReference, ...PaintReference[]];

/** Builds typed paint collections and groups of matching paints. */
export class PaintCatalog {
	/**
	 * Defines a collection of paints for a specific brand.
	 * @param brand The paint brand.
	 * @param definitions The paint definitions, keyed by SKU.
	 * @returns A collection of paints, keyed by SKU.
	 */
	public static definePaints<const B extends string, const D extends Record<string, PaintSourceDefinition>>(
		brand: B,
		definitions: D
	): PaintCollection<B, D> {
		const createPaint = <S extends keyof D & string>(sku: S, definition: D[S]): Paint<B, S, D[S]> => ({
			...definition,
			id: `${brand}:${sku}`,
			brand,
			sku
		});

		const paints = {} as MutablePaintCollection<B, D>;

		for (const sku of Object.keys(definitions) as Array<keyof D & string>) {
			paints[sku] = createPaint(sku, definitions[sku]);
		}

		return paints;
	}

	/**
	 * Defines groups of matching paints while preserving their literal types.
	 *
	 * Each match must contain at least two paint references.
	 *
	 * @param matches The paint match definitions.
	 * @returns The provided paint match definitions.
	 */
	public static defineMatches<const T extends readonly PaintMatchDefinition[]>(matches: T): T {
		return matches;
	}
}
