/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, expectTypeOf, it } from 'vitest';

import { PaintCatalog } from './paint-catalog';

describe('PaintCatalog.definePaints', () => {
	it('returns paints keyed by SKU with id, brand, and sku fields', () => {
		const paints = PaintCatalog.definePaints('citadel', {
			A1: { name: 'Red', mainColor: '#ff0000', colorGroups: [] },
			B2: { name: 'Blue', mainColor: '#0000ff', colorGroups: [] }
		});

		expectTypeOf(paints.A1.id).toEqualTypeOf<'citadel:A1'>();
		expectTypeOf(paints.B2.name).toEqualTypeOf<'Blue'>();
		expect(paints).toEqual({
			A1: { name: 'Red', mainColor: '#ff0000', id: 'citadel:A1', brand: 'citadel', sku: 'A1', colorGroups: [] },
			B2: { name: 'Blue', mainColor: '#0000ff', id: 'citadel:B2', brand: 'citadel', sku: 'B2', colorGroups: [] }
		});
	});

	it('preserves source definition properties on each paint', () => {
		const paints = PaintCatalog.definePaints('army-painter', {
			C3: { name: 'Green', mainColor: '#00ff00', colorGroups: [] }
		});

		expect(paints['C3']).toMatchObject({
			name: 'Green',
			mainColor: '#00ff00',
			colorGroups: [],
			id: 'army-painter:C3',
			brand: 'army-painter',
			sku: 'C3'
		});
	});

	it('returns an empty collection when no definitions are provided', () => {
		const paints = PaintCatalog.definePaints('two-thin-coats', {});

		expect(paints).toEqual({});
	});

	it('uses the definition key as sku even when it contains separators', () => {
		const paints = PaintCatalog.definePaints('vallejo-game-color', {
			'X-10_2': { name: 'Special', mainColor: '#123456', colorGroups: [] }
		});

		expect(paints['X-10_2']).toEqual({
			name: 'Special',
			mainColor: '#123456',
			colorGroups: [],
			id: 'vallejo-game-color:X-10_2',
			brand: 'vallejo-game-color',
			sku: 'X-10_2'
		});
	});

	it('prefers generated id, brand, and sku over conflicting values in source definitions', () => {
		const paints = PaintCatalog.definePaints('citadel', {
			Z9: {
				name: 'Override Check',
				mainColor: '#abcdef',
				id: 'wrong:id',
				brand: 'wrongBrand',
				sku: 'wrongSku'
			} as any
		});

		expect(paints['Z9'].id).toBe('citadel:Z9');
		expect(paints['Z9'].brand).toBe('citadel');
		expect(paints['Z9'].sku).toBe('Z9');
	});
});

describe('PaintCatalog.defineMatches', () => {
	it('returns the provided paint matches', () => {
		const matches = PaintCatalog.defineMatches([
			[{ id: 'citadel:A1' }, { id: 'army-painter:B2' }],
			[{ id: 'two-thin-coats:C3' }, { id: 'vallejo-game-color:D4' }]
		]);

		expect(matches).toEqual([
			[{ id: 'citadel:A1' }, { id: 'army-painter:B2' }],
			[{ id: 'two-thin-coats:C3' }, { id: 'vallejo-game-color:D4' }]
		]);
	});

	it('supports secondary paint references in a match', () => {
		const matches = PaintCatalog.defineMatches([
			[{ id: 'citadel:X1' }, { id: 'army-painter:Y1' }, { id: 'two-thin-coats:Z1' }, { id: 'vallejo-game-color:W1' }]
		]);

		expect(matches[0]).toEqual([
			{ id: 'citadel:X1' },
			{ id: 'army-painter:Y1' },
			{ id: 'two-thin-coats:Z1' },
			{ id: 'vallejo-game-color:W1' }
		]);
	});

	it('returns an empty array when no paint matches are provided', () => {
		const matches = PaintCatalog.defineMatches([]);

		expect(matches).toEqual([]);
	});

	it('keeps paint ids exactly as provided', () => {
		const matches = PaintCatalog.defineMatches([[{ id: 'citadel:SKU_10-XL' }, { id: 'army-painter:Q2' }]]);

		expectTypeOf(matches[0][0].id).toEqualTypeOf<'citadel:SKU_10-XL'>();
		expect(matches[0][0].id).toBe('citadel:SKU_10-XL');
		expect(matches[0][1].id).toBe('army-painter:Q2');
	});
});
