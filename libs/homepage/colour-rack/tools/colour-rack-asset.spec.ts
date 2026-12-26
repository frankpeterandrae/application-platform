/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import { ColourRackAsset, ColourRackSnapshot } from './colour-rack-asset';

const paint = {
	id: 'two-thin-coats:001',
	brand_id: 'two-thin-coats',
	sku: '001',
	name: 'Steel Shadow',
	category: 'S-ME',
	main_color: '#134ABC',
	secondary_color: '#123456',
	range: '4',
	row: 4,
	column: 1,
	barcode: '0123456789012'
} as const;
const other = {
	...paint,
	id: 'two-thin-coats:Verd',
	sku: 'Verd',
	secondary_color: null,
	range: null,
	barcode: null,
	row: null,
	column: null
} as const;

describe('ColourRackAsset', () => {
	it('maps paint and match fields while preserving coordinates and string identifiers', () => {
		const matches = [
			{ paint_id: paint.id, name: 'Basilisk (AP)' },
			{ paint_id: paint.id, name: 'Zinc (GW)' },
			{ paint_id: paint.id, name: 'Alloy (VGC)' },
			{ paint_id: paint.id, name: 'steel (GW)' },
			{ paint_id: paint.id, name: 'Alloy (VGC)' },
			{ paint_id: paint.id, name: 'Iron (VMC)' }
		];
		const result = ColourRackAsset.build([other, paint], matches);
		expect(result).toStrictEqual([
			{ name: 'Steel Shadow', sku: 'Verd', type: 'S-ME', mainColor: '#134ABC', alternativeNames: [], row: null, column: null },
			{
				name: 'Steel Shadow',
				sku: '001',
				type: 'S-ME',
				mainColor: '#134ABC',
				secondaryColor: '#123456',
				wave: '4',
				row: 4,
				column: 1,
				barcode: '0123456789012',
				alternativeNames: ['steel (GW)', 'Zinc (GW)', 'Alloy (VGC)', 'Basilisk (AP)', 'Iron (VMC)']
			}
		]);
		expect(ColourRackAsset.build([other, paint], matches.reverse())).toStrictEqual(result);
	});

	it.each([
		[{ row: 0 }, /two-thin-coats:001.*row/],
		[{ column: 1.5 }, /two-thin-coats:001.*column/],
		[{ name: undefined }, /two-thin-coats:001.*name/],
		[{ category: 'base' }, /two-thin-coats:001.*unsupported category/],
		[{ main_color: 'red' }, /two-thin-coats:001.*main_color/],
		[{ secondary_color: '#12345' }, /two-thin-coats:001.*secondary_color/],
		[{ barcode: 123 }, /two-thin-coats:001.*barcode/]
	])('rejects invalid paint fields (%j)', (fields, error) => {
		expect(() => ColourRackSnapshot.paints([{ ...paint, ...fields }])).toThrow(error);
	});

	it('rejects duplicate SKUs and orphan matches', () => {
		expect(() => ColourRackAsset.build([paint, paint], [])).toThrow(/two-thin-coats:001.*duplicate paint SKU/);
		expect(() => ColourRackAsset.build([paint], [{ paint_id: other.id, name: 'Green' }])).toThrow(
			/paint_match.json.*unknown paint two-thin-coats:Verd/
		);
	});

	it('validates match names before building the asset', () => {
		expect(() => ColourRackSnapshot.matches([{ paint_id: paint.id, name: '' }])).toThrow(/paint_match.json.*name/);
	});

	it('reports malformed snapshot structures and mismatched paint identifiers', () => {
		expect(() => ColourRackSnapshot.matches({})).toThrow(new TypeError('paint_match.json: expected a JSON array'));
		expect(() => ColourRackSnapshot.paints([null])).toThrow(new TypeError('two-thin-coats.json[0]: expected an object'));
		expect(() => ColourRackSnapshot.paints([{ ...paint, id: other.id }])).toThrow(
			/two-thin-coats:001.*expected matching brand_id and id/
		);
	});
});
