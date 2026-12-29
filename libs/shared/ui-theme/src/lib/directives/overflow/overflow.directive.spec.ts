/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';

import { OverflowMeasureDirective } from './overflow-measure.directive';
import { OverflowDirective } from './overflow.directive';
import type { OverflowPlacement } from './overflow.model';

@Component({
	imports: [OverflowDirective, OverflowMeasureDirective],
	template: `
		<div themeOverflow [overflowItems]="items()" [overflowGap]="gap()">
			<div class="fpa-overflow-measurements" aria-hidden="true" inert>
				@for (item of items(); track item) {
					<span themeOverflowMeasure [attr.data-item]="item" [overflowPlacement]="placements()[item] ?? 'auto'">
						{{ item }}
					</span>
				}

				@if (showTrigger()) {
					<span themeOverflowMeasure overflowPlacement="trigger" data-trigger> Menu </span>
				}
			</div>
		</div>
	`
})
class TestHostComponent {
	public readonly layout = viewChild.required(OverflowDirective<number>);

	public readonly items = signal([1, 2, 3, 4, 5, 6, 7, 8]);

	public readonly gap = signal(8);

	public readonly showTrigger = signal(true);

	public readonly placements = signal<Partial<Record<number, OverflowPlacement>>>({});
}

class ResizeObserverMock {
	private static readonly observers = new Map<Element, ResizeObserverMock>();

	constructor(private readonly callback: ResizeObserverCallback) {}

	public observe(element: Element): void {
		ResizeObserverMock.observers.set(element, this);
	}

	public disconnect(): void {
		for (const [element, observer] of ResizeObserverMock.observers) {
			if (observer === this) {
				ResizeObserverMock.observers.delete(element);
			}
		}
	}

	public static resize(element: Element, width: number): void {
		const observer = ResizeObserverMock.observers.get(element);

		if (!observer) {
			throw new Error('Element is not observed.');
		}

		const entry = {
			target: element,
			contentRect: new DOMRect(0, 0, width, 40),
			borderBoxSize: [{ inlineSize: width, blockSize: 40 }]
		} as unknown as ResizeObserverEntry;

		observer.callback([entry], observer as unknown as ResizeObserver);
	}

	public static isObserved(element: Element): boolean {
		return ResizeObserverMock.observers.has(element);
	}

	public static reset(): void {
		ResizeObserverMock.observers.clear();
	}
}

describe('OverflowDirective', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let component: TestHostComponent;
	let container: HTMLElement;
	let trigger: HTMLElement;
	let layout: OverflowDirective<number>;

	beforeEach(async () => {
		vi.stubGlobal('ResizeObserver', ResizeObserverMock);

		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 80, 40));

		await setupTestingModule({
			imports: [TestHostComponent]
		});

		fixture = TestBed.createComponent(TestHostComponent);
		component = fixture.componentInstance;

		fixture.detectChanges();
		await fixture.whenStable();

		container = fixture.nativeElement.querySelector('[themeOverflow]');
		trigger = fixture.nativeElement.querySelector('[data-trigger]');
		layout = component.layout();

		ResizeObserverMock.resize(trigger, 44);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		ResizeObserverMock.reset();
	});

	it('should wait for the initial container measurement', () => {
		expect(layout.ready()).toBe(false);
		expect(layout.visible()).toEqual([]);
		expect(layout.overflow()).toEqual([]);
	});

	it('should distribute items after receiving all measurements', () => {
		ResizeObserverMock.resize(container, 484);

		expect(layout.ready()).toBe(true);
		expect(layout.visible()).toEqual([1, 2, 3, 4, 5]);
		expect(layout.overflow()).toEqual([6, 7, 8]);
	});

	it('should react to decreasing and increasing container widths', () => {
		ResizeObserverMock.resize(container, 484);

		expect(layout.visible()).toEqual([1, 2, 3, 4, 5]);

		ResizeObserverMock.resize(container, 483);

		expect(layout.visible()).toEqual([1, 2, 3, 4]);
		expect(layout.overflow()).toEqual([5, 6, 7, 8]);

		ResizeObserverMock.resize(container, 572);

		expect(layout.visible()).toEqual([1, 2, 3, 4, 5, 6]);
		expect(layout.overflow()).toEqual([7, 8]);
	});

	it('should react to individual item width changes', () => {
		ResizeObserverMock.resize(container, 484);

		const firstItem = container.querySelector('[data-item="1"]')!;

		ResizeObserverMock.resize(firstItem, 81);

		expect(layout.visible()).toEqual([1, 2, 3, 4]);
		expect(layout.overflow()).toEqual([5, 6, 7, 8]);

		ResizeObserverMock.resize(firstItem, 80);

		expect(layout.visible()).toEqual([1, 2, 3, 4, 5]);
	});

	it('should react to trigger width changes', () => {
		ResizeObserverMock.resize(container, 484);

		expect(layout.visible()).toHaveLength(5);

		ResizeObserverMock.resize(trigger, 45);

		expect(layout.visible()).toHaveLength(4);

		ResizeObserverMock.resize(trigger, 44);

		expect(layout.visible()).toHaveLength(5);
	});

	it('should react to gap changes', () => {
		ResizeObserverMock.resize(container, 484);

		expect(layout.visible()).toHaveLength(5);

		component.gap.set(9);
		fixture.detectChanges();

		expect(layout.visible()).toHaveLength(4);
		expect(container.style.columnGap).toBe('9px');
	});

	it('should react to preferred placement changes', () => {
		ResizeObserverMock.resize(container, 484);

		component.placements.set({
			8: 'preferred'
		});

		fixture.detectChanges();

		expect(layout.visible()).toEqual([1, 2, 3, 4, 8]);
		expect(layout.overflow()).toEqual([5, 6, 7]);
	});

	it('should keep permanently overflowed items in the overflow area', () => {
		ResizeObserverMock.resize(container, 696);

		component.placements.set({
			8: 'overflow'
		});

		fixture.detectChanges();

		expect(layout.visible()).toEqual([1, 2, 3, 4, 5, 6, 7]);
		expect(layout.overflow()).toEqual([8]);
	});

	it('should handle dynamically removed items', async () => {
		ResizeObserverMock.resize(container, 484);

		component.items.set([1, 2, 3, 4, 5]);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(layout.ready()).toBe(true);
		expect(layout.visible()).toEqual([1, 2, 3, 4, 5]);
		expect(layout.overflow()).toEqual([]);
	});

	it('should handle dynamically added items', async () => {
		ResizeObserverMock.resize(container, 484);

		component.items.set([1, 2, 3, 4, 5]);
		fixture.detectChanges();
		await fixture.whenStable();

		component.items.set([1, 2, 3, 4, 5, 6]);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(layout.ready()).toBe(true);
		expect(layout.visible()).toEqual([1, 2, 3, 4, 5]);
		expect(layout.overflow()).toEqual([6]);
	});

	it('should wait for a missing trigger measurement', () => {
		ResizeObserverMock.resize(container, 484);

		component.showTrigger.set(false);
		fixture.detectChanges();

		expect(layout.ready()).toBe(false);
		expect(layout.visible()).toEqual([]);
		expect(layout.overflow()).toEqual([]);
	});

	it('should handle empty item collections without measurements', () => {
		component.items.set([]);
		fixture.detectChanges();

		expect(layout.ready()).toBe(true);
		expect(layout.visible()).toEqual([]);
		expect(layout.overflow()).toEqual([]);
	});

	it('should handle a container width of zero', () => {
		ResizeObserverMock.resize(container, 0);

		expect(layout.ready()).toBe(true);
		expect(layout.visible()).toEqual([]);
		expect(layout.overflow()).toEqual(component.items());
	});

	it('should disconnect observers for removed items', () => {
		const lastItem = container.querySelector('[data-item="8"]')!;

		expect(ResizeObserverMock.isObserved(lastItem)).toBe(true);

		component.items.set([1, 2, 3]);
		fixture.detectChanges();

		expect(ResizeObserverMock.isObserved(lastItem)).toBe(false);
	});

	it('should disconnect observers when destroyed', () => {
		expect(ResizeObserverMock.isObserved(container)).toBe(true);
		expect(ResizeObserverMock.isObserved(trigger)).toBe(true);

		fixture.destroy();

		expect(ResizeObserverMock.isObserved(container)).toBe(false);
		expect(ResizeObserverMock.isObserved(trigger)).toBe(false);
	});
});
