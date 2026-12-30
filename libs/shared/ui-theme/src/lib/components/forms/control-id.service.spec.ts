/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { APP_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { setupTestingModule } from '../../../test-setup';

import { ControlIdService } from './control-id.service';

describe('ControlIdService', () => {
	let service: ControlIdService;

	beforeEach(async () => {
		await setupTestingModule({
			providers: [{ provide: APP_ID, useValue: 'test-app' }]
		});

		service = TestBed.inject(ControlIdService);
	});

	it.each(['input', 'textarea', 'select', 'range'])('should include the application ID and the %s prefix', (prefix) => {
		expect(service.generateId(prefix)).toMatch(new RegExp(`^test-app-${prefix}-\\d+$`));
	});

	it('should generate unique IDs for repeated and different control types', () => {
		const prefixes = ['input', 'input', 'textarea', 'select', 'range'];
		const ids = prefixes.map((prefix) => service.generateId(prefix));

		expect(new Set(ids).size).toBe(ids.length);
	});
});
