/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';

import { OverflowMeasureDirective } from './overflow-measure.directive';

@Component({
	imports: [OverflowMeasureDirective],
	template: ` <span themeOverflowMeasure>Navigation</span> `
})
class TestHostComponent {
	public readonly measurement = viewChild.required(OverflowMeasureDirective);
}

describe('OverflowMeasureDirective', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let resizeCallback: ResizeObserverCallback;

	const observe = vi.fn();
	const disconnect = vi.fn();

	beforeEach(async () => {
		vi.stubGlobal(
			'ResizeObserver',
			class {
				constructor(callback: ResizeObserverCallback) {
					resizeCallback = callback;
				}

				public readonly observe = observe;
				public readonly disconnect = disconnect;
			}
		);

		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 120.5, 40));

		await setupTestingModule({
			imports: [TestHostComponent]
		});

		fixture = TestBed.createComponent(TestHostComponent);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	it('should measure the initial element width', async () => {
		fixture.detectChanges();
		await fixture.whenStable();

		expect(fixture.componentInstance.measurement().width()).toBe(120.5);
	});

	it('should observe the border-box dimensions', async () => {
		fixture.detectChanges();
		await fixture.whenStable();

		const element = fixture.nativeElement.querySelector('span');

		expect(observe).toHaveBeenCalledWith(element, {
			box: 'border-box'
		});
	});

	it.each([
		['update the measured width when the element resizes', 175.25, 40, 175.25],
		['preserve fractional widths', 83.375, 32, 83.375],
		['accept a measured width of zero', 0, 40, 0]
	])('should %s', async (_description, inlineSize, blockSize, result) => {
		fixture.detectChanges();
		await fixture.whenStable();

		resizeCallback(
			[
				{
					borderBoxSize: [{ inlineSize, blockSize }]
				} as unknown as ResizeObserverEntry
			],
			{} as ResizeObserver
		);

		expect(fixture.componentInstance.measurement().width()).toBe(result);
	});

	it('should ignore empty resize notifications', async () => {
		fixture.detectChanges();
		await fixture.whenStable();

		resizeCallback([], {} as ResizeObserver);

		expect(fixture.componentInstance.measurement().width()).toBe(120.5);
	});

	it('should use the initial measurement without ResizeObserver', async () => {
		vi.stubGlobal('ResizeObserver', undefined);

		fixture.detectChanges();
		await fixture.whenStable();

		expect(fixture.componentInstance.measurement().width()).toBe(120.5);
		expect(observe).not.toHaveBeenCalled();
	});

	it('should disconnect the observer on destruction', async () => {
		fixture.detectChanges();
		await fixture.whenStable();

		fixture.destroy();

		expect(disconnect).toHaveBeenCalledTimes(1);
	});

	it('should fall back to the bounding rectangle when border-box dimensions are unavailable', async () => {
		fixture.detectChanges();
		await fixture.whenStable();

		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 185.75, 40));

		resizeCallback(
			[
				{
					borderBoxSize: []
				} as unknown as ResizeObserverEntry
			],
			{} as ResizeObserver
		);

		expect(fixture.componentInstance.measurement().width()).toBe(185.75);
	});
});
