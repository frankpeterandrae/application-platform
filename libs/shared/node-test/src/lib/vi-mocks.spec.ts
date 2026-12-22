/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { DeepMock } from './vi-mocks';

describe('DeepMock', () => {
	it('does not expose a then function', () => {
		const mock = DeepMock<object>();

		expect(Reflect.get(mock, 'then')).toBeUndefined();
	});

	it('does not create mocks for Symbol.iterator', () => {
		const mock = DeepMock<object>();

		expect(Reflect.get(mock, Symbol.iterator)).toBeUndefined();
	});

	it('supports argument comparison in Vitest assertions', () => {
		const mock = DeepMock<object>();
		const callback = vi.fn();

		callback(mock, { value: 42 });

		expect(callback).toHaveBeenCalledWith(mock, { value: 42 });
	});
});
