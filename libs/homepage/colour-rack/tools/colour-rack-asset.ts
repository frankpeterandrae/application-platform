/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HexColor, PaintId } from '@application-platform/shared-paint';

import type { Color, ColorTypeCode } from '../src/lib/models/color.model';

const brand = 'two-thin-coats';
const matchBrandOrder = ['(GW)', '(VGC)', '(AP)'];
const types: ReadonlySet<string> = new Set<ColorTypeCode>(['M', 'S', 'H', 'ME', 'W', 'G', 'E', 'B', 'I', 'DA', 'S-ME', 'M-ME', 'H-ME']);
const hexColor = /^#[0-9a-f]{6}$/i;

interface PaintSnapshot {
	id: PaintId;
	brand_id: string;
	sku: string;
	name: string;
	range: string | null;
	category: ColorTypeCode;
	main_color: HexColor;
	secondary_color: HexColor | null;
	barcode: string | null;
	row: number | null;
	column: number | null;
}

interface PaintMatchRow {
	readonly paint_id: string;
	readonly name: string;
}

/** Builds the rack asset in snapshot order. */
export class ColourRackAsset {
	/** Maps validated paints and their alternative names to rack colors. */
	public static build(paintData: readonly PaintSnapshot[], matchData: readonly PaintMatchRow[]): Color[] {
		const paints = this.indexPaints(paintData);
		const names = this.indexAlternativeNames(matchData, paints);
		return Array.from(paints, ([sku, paint]) => ({
			name: paint.name,
			alternativeNames: [...(names.get(sku) ?? [])].sort((left, right) => {
				const brandOrder = this.matchBrandRank(left) - this.matchBrandRank(right);
				return brandOrder || left.localeCompare(right, 'en');
			}),
			type: paint.category,
			mainColor: paint.main_color,
			...(paint.secondary_color !== null ? { secondaryColor: paint.secondary_color } : {}),
			...(paint.range !== null ? { wave: paint.range } : {}),
			sku,
			row: paint.row,
			column: paint.column,
			...(paint.barcode !== null ? { barcode: paint.barcode } : {})
		}));
	}

	private static indexPaints(paintData: readonly PaintSnapshot[]): Map<string, PaintSnapshot> {
		const paints = new Map<string, PaintSnapshot>();
		for (const paint of paintData) {
			if (paints.has(paint.sku)) {
				throw new Error(`${paint.id}: duplicate paint SKU`);
			}
			paints.set(paint.sku, paint);
		}
		return paints;
	}

	private static indexAlternativeNames(
		matchData: readonly PaintMatchRow[],
		paints: ReadonlyMap<string, PaintSnapshot>
	): Map<string, Set<string>> {
		const names = new Map<string, Set<string>>();
		for (const { paint_id: id, name } of matchData) {
			if (!id.startsWith(brand + ':')) continue;
			const sku = id.slice(brand.length + 1);
			if (!paints.has(sku)) {
				throw new Error(`paint_match.json: unknown paint ${id}`);
			}
			const alternatives = names.get(sku) ?? new Set<string>();
			alternatives.add(name);
			names.set(sku, alternatives);
		}
		return names;
	}

	private static matchBrandRank(name: string): number {
		const index = matchBrandOrder.findIndex((suffix) => name.endsWith(suffix));
		return index === -1 ? matchBrandOrder.length : index;
	}
}

/** Validates JSON data before it enters the rack builder. */
export class ColourRackSnapshot {
	/** Validates paint fields and rack coordinates from the brand snapshot. */
	public static paints(data: unknown): PaintSnapshot[] {
		return this.rows(data, brand + '.json').map((paint, index) => {
			const sku = this.required(paint['sku'], 'sku', `two-thin-coats.json[${index}]`);
			const id = `two-thin-coats:${sku}` as const;
			if (paint['brand_id'] !== brand || paint['id'] !== id) {
				throw new Error(`${id}: expected matching brand_id and id`);
			}
			const category = this.required(paint['category'], 'category', id);
			if (!types.has(category)) {
				throw new Error(`${id}: unsupported category ${JSON.stringify(category)}`);
			}
			return {
				id,
				brand_id: brand,
				sku,
				name: this.required(paint['name'], 'name', id),
				category: category as ColorTypeCode,
				main_color: this.required(paint['main_color'], 'main_color', id, hexColor) as HexColor,
				secondary_color:
					paint['secondary_color'] === null
						? null
						: (this.required(paint['secondary_color'], 'secondary_color', id, hexColor) as HexColor),
				range: paint['range'] === null ? null : this.required(paint['range'], 'range', id),
				barcode: paint['barcode'] === null ? null : this.required(paint['barcode'], 'barcode', id, /^\d+$/),
				row: this.coordinate(paint['row'], 'row', id),
				column: this.coordinate(paint['column'], 'column', id)
			};
		});
	}

	/** Validates paint identifiers and names from the match snapshot. */
	public static matches(data: unknown): PaintMatchRow[] {
		return this.rows(data, 'paint_match.json').map((match, index) => {
			const source = `paint_match.json[${index}]`;
			const id = this.required(match['paint_id'], 'paint_id', source);
			return { paint_id: id, name: this.required(match['name'], 'name', `${source} (${id})`) };
		});
	}

	private static rows(data: unknown, source: string): Record<string, unknown>[] {
		if (!Array.isArray(data)) {
			throw new TypeError(`${source}: expected a JSON array`);
		}
		return data.map((row: unknown, index) => {
			if (!row || typeof row !== 'object' || Array.isArray(row)) {
				throw new TypeError(`${source}[${index}]: expected an object`);
			}
			return row as Record<string, unknown>;
		});
	}

	private static coordinate(value: unknown, field: string, id: string): number | null {
		if (value === null || value === undefined) return null;
		if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
			throw new TypeError(`${id}: invalid ${field}`);
		}
		return value;
	}

	private static required(value: unknown, field: string, context: string, pattern?: RegExp): string {
		if (typeof value !== 'string' || !value.trim() || (pattern && !pattern.test(value))) {
			throw new TypeError(`${context}: invalid or missing ${field} (${JSON.stringify(value)})`);
		}
		return value;
	}
}
