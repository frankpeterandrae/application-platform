/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, Directive, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';
import { ResizeObserverMock } from '../../testing/resize-observer.mock';

import { ElementWidthObserver } from './element-width-observer';

@Directive({
	selector: '[themeTestBorderBox]'
})
class BorderBoxDirective {
	public readonly width = ElementWidthObserver.observe('border-box');
}

@Component({
	imports: [BorderBoxDirective],
	template: `<span themeTestBorderBox>Measurement</span>`
})
class TestHostComponent {
	public readonly width = ElementWidthObserver.observe('content-box');

	public readonly measurement = viewChild.required(BorderBoxDirective);
}

describe('ElementWidthObserver', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let component: TestHostComponent;
	let container: HTMLElement;
	let element: HTMLElement;

	beforeEach(async () => {
		vi.stubGlobal('ResizeObserver', ResizeObserverMock);

		await setupTestingModule({
			imports: [TestHostComponent]
		});

		fixture = TestBed.createComponent(TestHostComponent);
		component = fixture.componentInstance;
		container = fixture.nativeElement;

		vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 120.5, 40));
	});

	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		ResizeObserverMock.reset();
	});

	async function render(): Promise<void> {
		fixture.detectChanges();
		await fixture.whenStable();

		element = container.querySelector('span')!;
	}

	it('should wait for the initial content-box measurement', async () => {
		await render();

		expect(component.width()).toBeNull();
	});

	it('should measure the initial border-box width after rendering', async () => {
		await render();

		expect(component.measurement().width()).toBe(120.5);
	});

	it('should observe the requested box dimensions', async () => {
		const observe = vi.spyOn(ResizeObserverMock.prototype, 'observe');

		await render();

		expect(observe).toHaveBeenCalledWith(container, {
			box: 'content-box'
		});

		expect(observe).toHaveBeenCalledWith(element, {
			box: 'border-box'
		});
	});

	it.each([
		[100, 120],
		[83.375, 103.625],
		[0, 0]
	])('should measure a content width of %f and border width of %f', async (contentWidth, borderWidth) => {
		await render();

		ResizeObserverMock.resize(container, contentWidth, borderWidth);
		ResizeObserverMock.resize(element, contentWidth, borderWidth);

		expect(component.width()).toBe(contentWidth);
		expect(component.measurement().width()).toBe(borderWidth);
	});

	it('should react to increasing and decreasing widths', async () => {
		await render();

		ResizeObserverMock.resize(container, 200);
		ResizeObserverMock.resize(element, 200);

		expect(component.width()).toBe(200);
		expect(component.measurement().width()).toBe(200);

		ResizeObserverMock.resize(container, 100);
		ResizeObserverMock.resize(element, 100);

		expect(component.width()).toBe(100);
		expect(component.measurement().width()).toBe(100);

		ResizeObserverMock.resize(container, 300);
		ResizeObserverMock.resize(element, 300);

		expect(component.width()).toBe(300);
		expect(component.measurement().width()).toBe(300);
	});

	it('should ignore empty resize notifications', async () => {
		await render();

		ResizeObserverMock.resize(container, 100);

		ResizeObserverMock.notify(container, []);
		ResizeObserverMock.notify(element, []);

		expect(component.width()).toBe(100);
		expect(component.measurement().width()).toBe(120.5);
	});

	it('should use the bounding rectangle when border-box dimensions are unavailable', async () => {
		await render();

		vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 185.75, 40));

		ResizeObserverMock.notify(element, [
			{
				borderBoxSize: []
			} as unknown as ResizeObserverEntry
		]);

		expect(component.measurement().width()).toBe(185.75);
	});

	it('should measure both box dimensions without ResizeObserver', async () => {
		vi.stubGlobal('ResizeObserver', undefined);

		Object.defineProperty(container, 'clientWidth', {
			configurable: true,
			value: 200
		});

		container.style.paddingLeft = '12px';
		container.style.paddingRight = '8px';
		container.style.border = '2px solid black';

		await render();

		expect(component.width()).toBe(180);
		expect(component.measurement().width()).toBe(120.5);

		expect(ResizeObserverMock.isObserved(container)).toBe(false);
		expect(ResizeObserverMock.isObserved(element)).toBe(false);
	});

	it('should prevent negative content widths without ResizeObserver', async () => {
		vi.stubGlobal('ResizeObserver', undefined);

		Object.defineProperty(container, 'clientWidth', {
			configurable: true,
			value: 10
		});

		container.style.paddingLeft = '12px';
		container.style.paddingRight = '8px';

		await render();

		expect(component.width()).toBe(0);
	});

	it('should disconnect observers on destruction', async () => {
		await render();

		expect(ResizeObserverMock.isObserved(container)).toBe(true);
		expect(ResizeObserverMock.isObserved(element)).toBe(true);

		fixture.destroy();

		expect(ResizeObserverMock.isObserved(container)).toBe(false);
		expect(ResizeObserverMock.isObserved(element)).toBe(false);
	});
});
