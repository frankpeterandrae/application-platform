/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { StarMapFileName } from './star-map-file-name';

describe('StarMapFileName', () => {
	describe('create', () => {
		it.each([
			['Halo Stars', 'halo-stars'],
			['  Halo   Stars  ', 'halo-stars'],
			['Halo: Stars!', 'halo-stars'],
			['HALO STARS', 'halo-stars'],
			['Map_01', 'map_01'],
			['Map-01', 'map-01'],
			['Map ÄÖÜ!', 'map-'],
			['', 'starmap'],
			['   ', 'starmap'],
			['!!!', 'starmap']
		])('should normalize "%s" to "%s"', (input, expected) => {
			expect(StarMapFileName.create(input, 'json')).toBe(`${expected}.json`);
		});

		it('should support SVG exports', () => {
			expect(StarMapFileName.create('Halo Stars', 'svg')).toBe('halo-stars.svg');
		});
	});
});
