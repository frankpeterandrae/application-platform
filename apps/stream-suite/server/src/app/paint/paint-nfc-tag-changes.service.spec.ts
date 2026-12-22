/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PaintNfcTagChangesService } from './paint-nfc-tag-changes.service';

describe('PaintNfcTagChangesService', () => {
	let service: PaintNfcTagChangesService;

	beforeEach(() => {
		service = new PaintNfcTagChangesService();
	});

	afterEach(() => {
		service.onModuleDestroy();
	});

	it('should notify subscribers about changes', () => {
		const listener = vi.fn();

		service.changed$.subscribe(listener);

		service.notifyChanged();

		expect(listener).toHaveBeenCalledOnce();
	});

	it('should notify all subscribers', () => {
		const firstListener = vi.fn();
		const secondListener = vi.fn();

		service.changed$.subscribe(firstListener);
		service.changed$.subscribe(secondListener);

		service.notifyChanged();

		expect(firstListener).toHaveBeenCalledOnce();
		expect(secondListener).toHaveBeenCalledOnce();
	});

	it('should emit every change notification', () => {
		const listener = vi.fn();

		service.changed$.subscribe(listener);

		service.notifyChanged();
		service.notifyChanged();

		expect(listener).toHaveBeenCalledTimes(2);
	});

	it('should not replay previous change notifications', () => {
		service.notifyChanged();

		const listener = vi.fn();

		service.changed$.subscribe(listener);

		expect(listener).not.toHaveBeenCalled();
	});

	it('should complete the change stream on destruction', () => {
		const complete = vi.fn();

		service.changed$.subscribe({ complete });

		service.onModuleDestroy();

		expect(complete).toHaveBeenCalledOnce();
	});
});
