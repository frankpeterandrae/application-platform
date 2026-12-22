/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint } from '@application-platform/shared-paint';
import type { PaintRecentSelectionRepository } from '@application-platform/stream-suite-paint-data-access';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PaintSelectionService } from './paint-selection.service';
import { PaintStateService } from './paint-state.service';

const paint: Paint = {
	id: 'citadel:21-03',
	brand: 'citadel',
	sku: '21-03',
	name: 'Mephiston Red',
	mainColor: '#991115',
	colorGroups: ['red']
};

const secondPaint: Paint = {
	id: 'citadel:21-04',
	brand: 'citadel',
	sku: '21-04',
	name: 'Test Paint',
	mainColor: '#123456',
	colorGroups: []
};

describe('PaintSelectionService', () => {
	let service: PaintSelectionService;
	let paintStateService: PaintStateService;

	const recentPaintRepository = {
		select: vi.fn()
	};

	beforeEach(() => {
		vi.resetAllMocks();

		paintStateService = new PaintStateService();

		service = new PaintSelectionService(paintStateService, recentPaintRepository as unknown as PaintRecentSelectionRepository);
	});

	afterEach(() => {
		service.onModuleDestroy();
	});

	describe('getCurrentPaint', () => {
		it('should return undefined initially', () => {
			expect(service.getCurrentPaint()).toBeUndefined();
		});

		it('should return the currently selected paint', () => {
			service.select(paint);

			expect(service.getCurrentPaint()).toEqual(paint);
		});
	});

	describe('select', () => {
		it('should update the paint state', () => {
			service.select(paint);

			expect(paintStateService.getCurrentPaint()).toEqual(paint);
		});

		it('should update the recent selection history', () => {
			service.select(paint);

			expect(recentPaintRepository.select).toHaveBeenCalledExactlyOnceWith(paint.id);
		});

		it('should emit the selected paint', () => {
			const listener = vi.fn();

			service.paintChanged$.subscribe(listener);
			service.select(paint);

			expect(listener).toHaveBeenCalledExactlyOnceWith(paint);
		});

		it('should update the state before emitting the change', () => {
			const listener = vi.fn(() => {
				expect(service.getCurrentPaint()).toEqual(paint);
			});

			service.paintChanged$.subscribe(listener);
			service.select(paint);

			expect(listener).toHaveBeenCalledOnce();
		});

		it('should replace the previous paint', () => {
			service.select(paint);
			service.select(secondPaint);

			expect(service.getCurrentPaint()).toEqual(secondPaint);
		});

		it('should allow selecting the same paint again', () => {
			const listener = vi.fn();

			service.paintChanged$.subscribe(listener);

			service.select(paint);
			service.select(paint);

			expect(listener).toHaveBeenCalledTimes(2);

			expect(recentPaintRepository.select).toHaveBeenCalledTimes(2);
		});

		it('should preserve the current paint when persistence fails', () => {
			service.select(paint);

			recentPaintRepository.select.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() => service.select(secondPaint)).toThrow('Database error');

			expect(service.getCurrentPaint()).toEqual(paint);
		});

		it('should not emit a change when persistence fails', () => {
			const listener = vi.fn();

			service.paintChanged$.subscribe(listener);

			recentPaintRepository.select.mockImplementationOnce(() => {
				throw new Error('Database error');
			});

			expect(() => service.select(paint)).toThrow('Database error');

			expect(listener).not.toHaveBeenCalled();
		});
	});

	describe('clear', () => {
		it('should clear the current selection', () => {
			service.select(paint);
			service.clear();

			expect(service.getCurrentPaint()).toBeUndefined();
		});

		it('should emit undefined', () => {
			service.select(paint);

			const listener = vi.fn();

			service.paintChanged$.subscribe(listener);
			service.clear();

			expect(listener).toHaveBeenCalledExactlyOnceWith(undefined);
		});

		it('should preserve the recent selection history', () => {
			service.select(paint);
			recentPaintRepository.select.mockClear();

			service.clear();

			expect(recentPaintRepository.select).not.toHaveBeenCalled();
		});

		it('should emit a change when no paint is selected', () => {
			const listener = vi.fn();

			service.paintChanged$.subscribe(listener);
			service.clear();

			expect(listener).toHaveBeenCalledExactlyOnceWith(undefined);
		});
	});

	describe('onModuleDestroy', () => {
		it('should complete the paint change stream', () => {
			const complete = vi.fn();

			service.paintChanged$.subscribe({
				complete
			});

			service.onModuleDestroy();

			expect(complete).toHaveBeenCalledOnce();
		});
	});
});
