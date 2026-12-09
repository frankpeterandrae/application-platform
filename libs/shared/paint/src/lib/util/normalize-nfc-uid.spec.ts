/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import { normalizeNfcUid } from './normalize-nfc-uid';

describe('normalizeNfcUid', () => {
	it.each([
		['0431D66DD72A81', '0431D66DD72A81'],
		['0431d66dd72a81', '0431D66DD72A81'],
		['04:31:d6:6d:d7:2a:81', '0431D66DD72A81'],
		['04-31-d6-6d-d7-2a-81', '0431D66DD72A81'],
		['04 31 d6 6d d7 2a 81', '0431D66DD72A81'],
		[' 0431D66DD72A81 ', '0431D66DD72A81'],
		['A1B2C3D4', 'A1B2C3D4'],
		['00112233445566778899', '00112233445566778899']
	])('should normalize UID %s', (input, expected) => {
		expect(normalizeNfcUid(input)).toBe(expected);
	});

	it.each([
		'',
		' ',
		'INVALID',
		'0431D66DD72A8',
		'0431D66DD72A810',
		'0431D66DD72A8G',
		'0x0431D66DD72A81',
		'04/31/D6/6D/D7/2A/81',
		'123456',
		'1234567890123456'
	])('should reject invalid UID %s', (input) => {
		expect(() => normalizeNfcUid(input)).toThrow('Invalid NFC tag UID.');
	});
});
