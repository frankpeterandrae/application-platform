/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';
import { ResizeObserverMock } from '../../../testing/resize-observer.mock';

import { OverflowMeasureDirective } from './overflow-measure.directive';

@Component({
	imports: [OverflowMeasureDirective],
	template: `
		<span themeOverflowMeasure>Navigation</span>
		<span themeOverflowMeasure overflowPlacement="trigger" #trigger="themeOverflowMeasure">Menu</span>
	`
})
class TestHostComponent {
	public readonly measurement = viewChild.required(OverflowMeasureDirective);

	public readonly trigger = viewChild.required<OverflowMeasureDirective>('trigger');
}

describe('OverflowMeasureDirective', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let component: TestHostComponent;

	beforeEach(async () => {
		vi.stubGlobal('ResizeObserver', ResizeObserverMock);

		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 120.5, 40));

		await setupTestingModule({
			imports: [TestHostComponent]
		});

		fixture = TestBed.createComponent(TestHostComponent);
		component = fixture.componentInstance;

		fixture.detectChanges();
		await fixture.whenStable();
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		ResizeObserverMock.reset();
	});

	it('should expose the initial element width', () => {
		expect(component.measurement().width()).toBe(120.5);
	});

	it('should expose the updated border-box width', () => {
		const element = fixture.nativeElement.querySelector('span');

		ResizeObserverMock.resize(element, 150, 175);

		expect(component.measurement().width()).toBe(175);
	});

	it('should use automatic placement by default', () => {
		expect(component.measurement().overflowPlacement()).toBe('auto');
	});

	it('should expose the configured trigger placement', () => {
		expect(component.trigger().overflowPlacement()).toBe('trigger');
	});
});
