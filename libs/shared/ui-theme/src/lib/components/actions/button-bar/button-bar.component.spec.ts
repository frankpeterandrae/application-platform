/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';
import { ResizeObserverMock } from '../../../../testing/resize-observer.mock';
import { ButtonColorDefinition } from '../../../enums';
import type { ButtonConfigModel } from '../../../model';

import { ButtonBarComponent } from './button-bar.component';

describe('ButtonBarComponent', () => {
	let fixture: ComponentFixture<ButtonBarComponent>;
	let host: HTMLElement;
	let buttons: ButtonConfigModel[];

	beforeEach(async () => {
		vi.stubGlobal('ResizeObserver', ResizeObserverMock);

		await setupTestingModule({
			imports: [ButtonBarComponent]
		});

		fixture = TestBed.createComponent(ButtonBarComponent);
		host = fixture.nativeElement;

		buttons = [
			{
				buttonText: 'Save',
				color: ButtonColorDefinition.PRIMARY,
				callback: vi.fn()
			},
			{
				buttonText: 'Edit',
				color: ButtonColorDefinition.INFO,
				callback: vi.fn()
			},
			{
				buttonText: 'Delete',
				color: ButtonColorDefinition.DANGER,
				callback: vi.fn()
			}
		];

		fixture.componentRef.setInput('buttons', buttons);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		ResizeObserverMock.reset();
	});

	describe('rendering', () => {
		it('should render a separated horizontal group aligned to the end by default', () => {
			fixture.detectChanges();

			const group = host.querySelector('[role="group"]');

			expect(group).not.toBeNull();
			expect(group?.getAttribute('data-alignment')).toBe('end');
			expect(group?.getAttribute('data-orientation')).toBe('horizontal');
			expect(group?.classList.contains('fpa-button-bar-grouped')).toBe(false);
			expect(group?.hasAttribute('aria-orientation')).toBe(false);
		});

		it('should render configured buttons in their original order', () => {
			fixture.detectChanges();

			const renderedButtons = Array.from(host.querySelectorAll('button'));

			expect(renderedButtons.map((button) => button.textContent.trim())).toEqual(['Save', 'Edit', 'Delete']);
		});

		it('should render an empty collection without measurement elements', () => {
			fixture.componentRef.setInput('buttons', []);
			fixture.componentRef.setInput('appearance', 'grouped');
			fixture.detectChanges();

			expect(host.querySelectorAll('button')).toHaveLength(0);
			expect(host.querySelector('[themeOverflowMeasure]')).toBeNull();
		});

		it('should render a single grouped button without measurement elements', () => {
			fixture.componentRef.setInput('buttons', buttons.slice(0, 1));
			fixture.componentRef.setInput('appearance', 'grouped');
			fixture.detectChanges();

			expect(host.querySelectorAll('button')).toHaveLength(1);
			expect(host.querySelector('[themeOverflowMeasure]')).toBeNull();
		});

		it('should invoke only the callback of the clicked button', () => {
			fixture.detectChanges();

			const renderedButtons = host.querySelectorAll('button');

			renderedButtons[1].click();

			expect(buttons[0].callback).not.toHaveBeenCalled();
			expect(buttons[1].callback).toHaveBeenCalledOnce();
			expect(buttons[2].callback).not.toHaveBeenCalled();
		});

		it('should update rendered buttons when the configuration changes', () => {
			fixture.detectChanges();

			fixture.componentRef.setInput('buttons', buttons.slice(1));
			fixture.detectChanges();

			const renderedButtons = Array.from(host.querySelectorAll('button'));

			expect(renderedButtons.map((button) => button.textContent.trim())).toEqual(['Edit', 'Delete']);
		});

		it('should apply the configured accessible name', () => {
			fixture.componentRef.setInput('ariaLabel', 'Editor actions');
			fixture.detectChanges();

			const group = host.querySelector('[role="group"]');

			expect(group?.getAttribute('aria-label')).toBe('Editor actions');
		});
	});

	describe('responsive layout', () => {
		beforeEach(() => {
			fixture.componentRef.setInput('appearance', 'grouped');
		});

		it('should retain horizontal orientation before the container is measured', () => {
			fixture.detectChanges();

			const group = host.querySelector('[role="group"]');

			expect(group?.getAttribute('data-orientation')).toBe('horizontal');
		});

		it('should switch orientation based on the available content width', async () => {
			fixture.detectChanges();
			await fixture.whenStable();

			const group = host.querySelector('[role="group"]');
			const measurement = host.querySelector<HTMLElement>('[themeOverflowMeasure]');

			if (!measurement) {
				throw new Error('Measurement element not found.');
			}

			ResizeObserverMock.resize(measurement, 298, 300);

			ResizeObserverMock.resize(host, 300, 320);
			fixture.detectChanges();

			expect(group?.getAttribute('data-orientation')).toBe('horizontal');

			ResizeObserverMock.resize(host, 299, 320);
			fixture.detectChanges();

			expect(group?.getAttribute('data-orientation')).toBe('vertical');

			ResizeObserverMock.resize(host, 400, 420);
			fixture.detectChanges();

			expect(group?.getAttribute('data-orientation')).toBe('horizontal');
		});

		it('should react to changes in the required button width', async () => {
			fixture.detectChanges();
			await fixture.whenStable();

			const group = host.querySelector('[role="group"]');
			const measurement = host.querySelector<HTMLElement>('[themeOverflowMeasure]');

			if (!measurement) {
				throw new Error('Measurement element not found.');
			}

			ResizeObserverMock.resize(host, 300);
			ResizeObserverMock.resize(measurement, 250);
			fixture.detectChanges();

			expect(group?.getAttribute('data-orientation')).toBe('horizontal');

			ResizeObserverMock.resize(measurement, 350);
			fixture.detectChanges();

			expect(group?.getAttribute('data-orientation')).toBe('vertical');

			ResizeObserverMock.resize(measurement, 280);
			fixture.detectChanges();

			expect(group?.getAttribute('data-orientation')).toBe('horizontal');
		});

		it('should handle a container width of zero', async () => {
			fixture.detectChanges();
			await fixture.whenStable();

			const measurement = host.querySelector<HTMLElement>('[themeOverflowMeasure]');

			if (!measurement) {
				throw new Error('Measurement element not found.');
			}

			ResizeObserverMock.resize(measurement, 300);
			ResizeObserverMock.resize(host, 0);
			fixture.detectChanges();

			expect(host.querySelector('[role="group"]')?.getAttribute('data-orientation')).toBe('vertical');
		});

		it('should preserve explicitly configured vertical orientation', () => {
			fixture.componentRef.setInput('orientation', 'vertical');
			fixture.detectChanges();

			expect(host.querySelector('[role="group"]')?.getAttribute('data-orientation')).toBe('vertical');
			expect(host.querySelector('[themeOverflowMeasure]')).toBeNull();
		});

		it('should not create measurement elements for separated buttons', () => {
			fixture.componentRef.setInput('appearance', 'separated');
			fixture.detectChanges();

			expect(host.querySelector('[themeOverflowMeasure]')).toBeNull();
		});

		it('should keep measurement buttons hidden and disabled', () => {
			fixture.detectChanges();

			const container = host.querySelector('.fpa-overflow-measurements');
			const measurementButtons = host.querySelectorAll<HTMLButtonElement>('[themeOverflowMeasure] button');

			expect(container?.getAttribute('aria-hidden')).toBe('true');
			expect(container?.hasAttribute('inert')).toBe(true);
			expect(measurementButtons).toHaveLength(buttons.length);

			for (const button of measurementButtons) {
				expect(button.disabled).toBe(true);
				expect(button.type).toBe('button');
			}
		});

		it('should remove the measurement observer when grouping is disabled', async () => {
			fixture.detectChanges();
			await fixture.whenStable();

			const measurement = host.querySelector<HTMLElement>('[themeOverflowMeasure]');

			if (!measurement) {
				throw new Error('Measurement element not found.');
			}

			expect(ResizeObserverMock.isObserved(measurement)).toBe(true);

			fixture.componentRef.setInput('appearance', 'separated');
			fixture.detectChanges();

			expect(host.querySelector('[themeOverflowMeasure]')).toBeNull();
			expect(ResizeObserverMock.isObserved(measurement)).toBe(false);
		});
	});

	describe('toolbar', () => {
		beforeEach(() => {
			fixture.componentRef.setInput('mode', 'toolbar');
			fixture.componentRef.setInput('ariaLabel', 'Editor actions');
		});

		it('should expose toolbar semantics', () => {
			fixture.detectChanges();

			const toolbar = host.querySelector('[role="toolbar"]');

			expect(toolbar?.getAttribute('aria-label')).toBe('Editor actions');
			expect(toolbar?.getAttribute('aria-orientation')).toBe('horizontal');
		});

		it('should expose the configured vertical orientation', () => {
			fixture.componentRef.setInput('orientation', 'vertical');
			fixture.detectChanges();

			expect(host.querySelector('[role="toolbar"]')?.getAttribute('aria-orientation')).toBe('vertical');
		});

		it('should provide a single tab stop on the first enabled button', () => {
			fixture.componentRef.setInput(
				'buttons',
				buttons.map((button, index) => ({
					...button,
					disabled: index === 0
				}))
			);
			fixture.detectChanges();

			const renderedButtons = Array.from(host.querySelectorAll('button'));

			expect(renderedButtons.map((button) => button.tabIndex)).toEqual([-1, 0, -1]);
		});

		it('should not provide a tab stop when all buttons are disabled', () => {
			fixture.componentRef.setInput(
				'buttons',
				buttons.map((button) => ({
					...button,
					disabled: true
				}))
			);
			fixture.detectChanges();

			const renderedButtons = Array.from(host.querySelectorAll('button'));

			expect(renderedButtons.map((button) => button.tabIndex)).toEqual([-1, -1, -1]);
		});

		it('should update the tab stop when another button receives focus', () => {
			fixture.detectChanges();

			const renderedButtons = Array.from(host.querySelectorAll('button'));

			renderedButtons[2].focus();
			fixture.detectChanges();

			expect(renderedButtons.map((button) => button.tabIndex)).toEqual([-1, -1, 0]);
		});

		it('should fall back to the first enabled button when the active button is disabled', () => {
			fixture.detectChanges();

			const renderedButtons = Array.from(host.querySelectorAll('button'));

			renderedButtons[1].focus();
			fixture.detectChanges();

			expect(renderedButtons[1].tabIndex).toBe(0);

			fixture.componentRef.setInput(
				'buttons',
				buttons.map((button, index) => ({
					...button,
					disabled: index === 1
				}))
			);
			fixture.detectChanges();

			expect(renderedButtons.map((button) => button.tabIndex)).toEqual([0, -1, -1]);
		});

		it('should recover the tab stop when the active button is removed', () => {
			fixture.detectChanges();

			const renderedButtons = host.querySelectorAll('button');

			renderedButtons[2].focus();
			fixture.detectChanges();

			fixture.componentRef.setInput('buttons', buttons.slice(0, 2));
			fixture.detectChanges();

			const remainingButtons = Array.from(host.querySelectorAll('button'));

			expect(remainingButtons.map((button) => button.tabIndex)).toEqual([0, -1]);
		});

		it('should restore native tab navigation when switching to group mode', () => {
			fixture.detectChanges();

			fixture.componentRef.setInput('mode', 'group');
			fixture.detectChanges();

			const group = host.querySelector('[role="group"]');

			expect(group?.hasAttribute('aria-orientation')).toBe(false);
			expect(host.querySelectorAll('button[tabindex]')).toHaveLength(0);
		});
	});

	describe('keyboard navigation', () => {
		beforeEach(() => {
			fixture.componentRef.setInput('mode', 'toolbar');
		});

		it.each([
			{ orientation: 'horizontal', key: 'ArrowRight', from: 0, to: 1 },
			{ orientation: 'horizontal', key: 'ArrowLeft', from: 1, to: 0 },
			{ orientation: 'horizontal', key: 'ArrowRight', from: 2, to: 0 },
			{ orientation: 'horizontal', key: 'ArrowLeft', from: 0, to: 2 },
			{ orientation: 'vertical', key: 'ArrowDown', from: 0, to: 1 },
			{ orientation: 'vertical', key: 'ArrowUp', from: 1, to: 0 },
			{ orientation: 'vertical', key: 'ArrowDown', from: 2, to: 0 },
			{ orientation: 'vertical', key: 'ArrowUp', from: 0, to: 2 },
			{ orientation: 'horizontal', key: 'Home', from: 2, to: 0 },
			{ orientation: 'horizontal', key: 'End', from: 0, to: 2 }
		])('should navigate from $from to $to using $key in $orientation mode', ({ orientation, key, from, to }) => {
			fixture.componentRef.setInput('orientation', orientation);
			fixture.detectChanges();

			const renderedButtons = host.querySelectorAll('button');
			const event = new KeyboardEvent('keydown', {
				key,
				bubbles: true,
				cancelable: true
			});

			renderedButtons[from].focus();
			renderedButtons[from].dispatchEvent(event);
			fixture.detectChanges();

			expect(document.activeElement).toBe(renderedButtons[to]);
			expect(renderedButtons[to].tabIndex).toBe(0);
			expect(event.defaultPrevented).toBe(true);
		});

		it('should skip disabled buttons during keyboard navigation', () => {
			fixture.componentRef.setInput(
				'buttons',
				buttons.map((button, index) => ({
					...button,
					disabled: index === 1
				}))
			);
			fixture.detectChanges();

			const renderedButtons = host.querySelectorAll('button');

			renderedButtons[0].focus();
			renderedButtons[0].dispatchEvent(
				new KeyboardEvent('keydown', {
					key: 'ArrowRight',
					bubbles: true,
					cancelable: true
				})
			);

			expect(document.activeElement).toBe(renderedButtons[2]);
		});

		it.each([
			{ key: 'Tab' },
			{ key: 'Enter' },
			{ key: ' ' },
			{ key: 'Escape' },
			{ key: 'ArrowDown' },
			{ key: 'ArrowUp' },
			{ key: 'ArrowRight', altKey: true },
			{ key: 'ArrowRight', ctrlKey: true },
			{ key: 'ArrowRight', metaKey: true },
			{ key: 'ArrowRight', shiftKey: true }
		])('should preserve native keyboard behavior for %o', (options) => {
			fixture.detectChanges();

			const renderedButtons = host.querySelectorAll('button');
			const event = new KeyboardEvent('keydown', {
				...options,
				bubbles: true,
				cancelable: true
			});

			renderedButtons[0].focus();
			renderedButtons[0].dispatchEvent(event);

			expect(document.activeElement).toBe(renderedButtons[0]);
			expect(event.defaultPrevented).toBe(false);
		});

		it('should ignore arrow keys in group mode', () => {
			fixture.componentRef.setInput('mode', 'group');
			fixture.detectChanges();

			const renderedButtons = host.querySelectorAll('button');
			const event = new KeyboardEvent('keydown', {
				key: 'ArrowRight',
				bubbles: true,
				cancelable: true
			});

			renderedButtons[0].focus();
			renderedButtons[0].dispatchEvent(event);

			expect(document.activeElement).toBe(renderedButtons[0]);
			expect(event.defaultPrevented).toBe(false);
		});

		it('should ignore keyboard events originating from disabled buttons', () => {
			fixture.componentRef.setInput(
				'buttons',
				buttons.map((button, index) => ({
					...button,
					disabled: index === 0
				}))
			);
			fixture.detectChanges();

			const renderedButtons = host.querySelectorAll('button');
			const event = new KeyboardEvent('keydown', {
				key: 'ArrowRight',
				bubbles: true,
				cancelable: true
			});

			renderedButtons[0].dispatchEvent(event);

			expect(event.defaultPrevented).toBe(false);
		});
	});
});
