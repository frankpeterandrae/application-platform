/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';
import { ResizeObserverMock } from '../../../../testing/resize-observer.mock';

import { TabGroupComponent } from './tab-group.component';
import { TabComponent } from './tab.component';

// Test wrapper component to hold TabGroup with Tab children
@Component({
	imports: [TabGroupComponent, TabComponent],
	template: `
		<theme-tab-group>
			<theme-tab label="Tab 1">
				<div class="content-1">Content 1</div>
			</theme-tab>

			<theme-tab label="Tab 2">
				<div class="content-2">Content 2</div>
			</theme-tab>

			<theme-tab label="Tab 3">
				<div class="content-3">Content 3</div>
			</theme-tab>
		</theme-tab-group>
	`
})
class TestHostComponent {}

describe('TabGroupComponent', () => {
	let fixture: ComponentFixture<TestHostComponent>;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [TestHostComponent, TabGroupComponent, TabComponent]
		});
		fixture = TestBed.createComponent(TestHostComponent);
		fixture.detectChanges();
	});

	it('should activate the first tab when none is initially active', () => {
		fixture.detectChanges();

		const buttons = fixture.nativeElement.querySelectorAll('[role="tab"]');

		expect(buttons[0].getAttribute('aria-selected')).toBe('true');
		expect(buttons[1].getAttribute('aria-selected')).toBe('false');
		expect(buttons[2].getAttribute('aria-selected')).toBe('false');
	});

	it('should activate a tab with Space', async () => {
		await fixture.whenStable();
		fixture.detectChanges();

		const buttons = fixture.nativeElement.querySelectorAll('[role="tab"]');

		const event = new KeyboardEvent('keydown', {
			key: ' ',
			bubbles: true,
			cancelable: true
		});

		buttons[2].dispatchEvent(event);
		fixture.detectChanges();

		expect(event.defaultPrevented).toBe(true);
		expect(buttons[2].getAttribute('aria-selected')).toBe('true');
		expect(document.activeElement).toBe(buttons[2]);
	});

	it('should render configured tab headers', () => {
		const buttons = fixture.nativeElement.querySelectorAll('[role="tab"]');

		expect(buttons).toHaveLength(3);
		expect(buttons[0].textContent).toContain('Tab 1');
		expect(buttons[1].textContent).toContain('Tab 2');
		expect(buttons[2].textContent).toContain('Tab 3');
	});

	it('should expose tab semantics and associate each tab with its panel', () => {
		fixture.detectChanges();

		const element = fixture.nativeElement as HTMLElement;
		const tabList = element.querySelector('[role="tablist"]');
		const buttons = element.querySelectorAll<HTMLButtonElement>('[role="tab"]');
		const panels = element.querySelectorAll<HTMLElement>('[role="tabpanel"]');

		expect(tabList).not.toBeNull();
		expect(buttons).toHaveLength(3);
		expect(panels).toHaveLength(3);

		const ids = [...buttons, ...panels].map((item) => item.id);

		expect(ids).not.toContain('');
		expect(new Set(ids).size).toBe(ids.length);

		buttons.forEach((button, index) => {
			const panel = panels[index];

			expect(button.getAttribute('aria-controls')).toBe(panel.id);
			expect(panel.getAttribute('aria-labelledby')).toBe(button.id);
			expect(panel.tabIndex).toBe(0);
			expect(panel.hidden).toBe(index !== 0);
		});
	});

	it.each([
		{ key: 'ArrowRight', currentIndex: 0, expectedIndex: 1 },
		{ key: 'ArrowRight', currentIndex: 2, expectedIndex: 0 },
		{ key: 'ArrowLeft', currentIndex: 1, expectedIndex: 0 },
		{ key: 'ArrowLeft', currentIndex: 0, expectedIndex: 2 },
		{ key: 'Home', currentIndex: 2, expectedIndex: 0 },
		{ key: 'End', currentIndex: 0, expectedIndex: 2 }
	])('should navigate with $key from tab $currentIndex to tab $expectedIndex', async ({ key, currentIndex, expectedIndex }) => {
		await fixture.whenStable();

		const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('[role="tab"]');
		const panels: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('[role="tabpanel"]');

		buttons[currentIndex].click();
		fixture.detectChanges();

		const event = new KeyboardEvent('keydown', {
			key,
			bubbles: true,
			cancelable: true
		});

		buttons[currentIndex].dispatchEvent(event);
		fixture.detectChanges();

		expect(event.defaultPrevented).toBe(true);

		buttons.forEach((button, index) => {
			expect(button.getAttribute('aria-selected')).toBe(String(index === expectedIndex));
			expect(button.getAttribute('tabindex')).toBe(index === expectedIndex ? '0' : '-1');
			expect(panels[index].hidden).toBe(index !== expectedIndex);
		});

		expect(document.activeElement).toBe(buttons[expectedIndex]);
	});

	it('should ignore unsupported navigation keys', () => {
		const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('[role="tab"]');

		const event = new KeyboardEvent('keydown', {
			key: 'Escape',
			bubbles: true,
			cancelable: true
		});

		buttons[0].dispatchEvent(event);
		fixture.detectChanges();

		expect(event.defaultPrevented).toBe(false);
		expect(buttons[0].getAttribute('aria-selected')).toBe('true');
		expect(buttons[1].getAttribute('aria-selected')).toBe('false');
		expect(buttons[2].getAttribute('aria-selected')).toBe('false');
	});

	it('should ensure that only one tab remains active', async () => {
		const tabs = fixture.debugElement.queryAll(By.directive(TabComponent)).map((element) => element.componentInstance as TabComponent);

		tabs[0].active.set(false);
		tabs[1].active.set(true);
		tabs[2].active.set(true);

		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		expect(tabs.map((tab) => tab.active())).toEqual([false, true, false]);
	});

	it.each([
		{ input: 'ariaLabel', attribute: 'aria-label', value: 'Project settings' },
		{ input: 'ariaLabelledBy', attribute: 'aria-labelledby', value: 'project-settings' }
	])('should apply $attribute to the tab list', ({ input, attribute, value }) => {
		const groupFixture = TestBed.createComponent(TabGroupComponent);

		groupFixture.componentRef.setInput(input, value);
		groupFixture.detectChanges();

		const tabList: HTMLElement = groupFixture.nativeElement.querySelector('[role="tablist"]');

		expect(tabList.getAttribute(attribute)).toBe(value);
	});

	it('should handle an empty tab group', async () => {
		const emptyFixture = TestBed.createComponent(TabGroupComponent);

		emptyFixture.detectChanges();
		await emptyFixture.whenStable();

		const element = emptyFixture.nativeElement as HTMLElement;

		expect(element.querySelectorAll('[role="tab"]')).toHaveLength(0);
		expect(element.querySelectorAll('[role="tabpanel"]')).toHaveLength(0);
		expect(element.querySelectorAll('button')).toHaveLength(0);
		expect(element.querySelector('.tab-indicator')).toBeNull();
	});
});

describe('TabGroupComponent layout and scrolling', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let element: HTMLElement;
	let bar: HTMLElement;
	let list: HTMLElement;
	let buttons: NodeListOf<HTMLButtonElement>;

	const scrollBy = vi.fn();

	const resize = (width: number, visibleWidth: number, contentWidth: number): void => {
		Object.defineProperty(bar, 'clientWidth', {
			configurable: true,
			value: width
		});

		Object.defineProperties(list, {
			clientWidth: {
				configurable: true,
				value: visibleWidth
			},
			scrollWidth: {
				configurable: true,
				value: contentWidth
			}
		});

		ResizeObserverMock.resize(bar, width);
		fixture.detectChanges();
	};

	const scrollTo = (position: number): void => {
		list.scrollLeft = position;
		list.dispatchEvent(new Event('scroll'));
		fixture.detectChanges();
	};

	const getScrollButtons = (): NodeListOf<HTMLButtonElement> => element.querySelectorAll<HTMLButtonElement>('.tab-scroll-button');

	beforeEach(async () => {
		vi.stubGlobal('ResizeObserver', ResizeObserverMock);

		await setupTestingModule({
			imports: [TestHostComponent, TabGroupComponent, TabComponent]
		});

		fixture = TestBed.createComponent(TestHostComponent);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();

		element = fixture.nativeElement as HTMLElement;

		const tabBar = element.querySelector<HTMLElement>('.tab-bar');
		const tabList = element.querySelector<HTMLElement>('.tab-list');

		assert(tabBar);
		assert(tabList);

		bar = tabBar;
		list = tabList;

		buttons = element.querySelectorAll<HTMLButtonElement>('[role="tab"]');

		Object.defineProperty(list, 'scrollBy', {
			configurable: true,
			value: scrollBy
		});
	});

	afterEach(() => {
		scrollBy.mockReset();
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		ResizeObserverMock.reset();
	});

	it('should observe the tab bar, tab list and tab buttons and disconnect on destruction', () => {
		const observedElements = [bar, list, ...buttons];

		observedElements.forEach((item) => {
			expect(ResizeObserverMock.isObserved(item)).toBe(true);
		});

		fixture.destroy();

		observedElements.forEach((item) => {
			expect(ResizeObserverMock.isObserved(item)).toBe(false);
		});
	});

	it.each([
		{ position: 0, leftVisible: false, rightVisible: true },
		{ position: 200, leftVisible: true, rightVisible: true },
		{ position: 400, leftVisible: true, rightVisible: false }
	])('should update scroll buttons at position $position', ({ position, leftVisible, rightVisible }) => {
		resize(288, 200, 600);
		scrollTo(position);

		const scrollButtons = getScrollButtons();

		expect(scrollButtons).toHaveLength(2);

		const [left, right] = scrollButtons;

		expect(left.getAttribute('aria-hidden')).toBe(leftVisible ? null : 'true');
		expect(right.getAttribute('aria-hidden')).toBe(rightVisible ? null : 'true');

		expect(left.tabIndex).toBe(leftVisible ? 0 : -1);
		expect(right.tabIndex).toBe(rightVisible ? 0 : -1);
	});

	it('should add and remove scroll buttons when the available width changes', () => {
		resize(800, 800, 800);

		expect(getScrollButtons()).toHaveLength(0);

		resize(288, 200, 600);

		expect(getScrollButtons()).toHaveLength(2);

		resize(800, 800, 800);

		expect(getScrollButtons()).toHaveLength(0);
	});

	it.each([
		{ direction: 'left', buttonIndex: 0, distance: -160 },
		{ direction: 'right', buttonIndex: 1, distance: 160 }
	])('should scroll to the $direction without changing the active tab', ({ buttonIndex, distance }) => {
		resize(288, 200, 600);
		scrollTo(200);

		const scrollButtons = getScrollButtons();

		scrollButtons[buttonIndex].click();
		fixture.detectChanges();

		expect(scrollBy).toHaveBeenCalledExactlyOnceWith({
			left: distance,
			behavior: 'auto'
		});

		expect(buttons[0].getAttribute('aria-selected')).toBe('true');
	});

	it.each([
		{ position: 0, focusedButton: 0, expectedButton: 1 },
		{ position: 400, focusedButton: 1, expectedButton: 0 }
	])(
		'should transfer focus when a scroll button becomes unavailable at position $position',
		({ position, focusedButton, expectedButton }) => {
			resize(288, 200, 600);
			scrollTo(200);

			const scrollButtons = getScrollButtons();

			scrollButtons[focusedButton].focus();

			expect(document.activeElement).toBe(scrollButtons[focusedButton]);

			scrollTo(position);

			expect(document.activeElement).toBe(scrollButtons[expectedButton]);
		}
	);

	it('should restore focus to the active tab when overflow disappears', () => {
		resize(288, 200, 600);

		const scrollButtons = getScrollButtons();

		scrollButtons[1].focus();

		expect(document.activeElement).toBe(scrollButtons[1]);

		resize(800, 800, 800);

		expect(getScrollButtons()).toHaveLength(0);
		expect(document.activeElement).toBe(buttons[0]);
	});

	it.each([
		{
			description: 'outside the left edge',
			buttonLeft: -50,
			buttonWidth: 100,
			initialScroll: 100,
			expectedScroll: 50
		},
		{
			description: 'outside the right edge',
			buttonLeft: 150,
			buttonWidth: 100,
			initialScroll: 100,
			expectedScroll: 150
		},
		{
			description: 'wider than the visible area',
			buttonLeft: 20,
			buttonWidth: 250,
			initialScroll: 100,
			expectedScroll: 120
		},
		{
			description: 'already fully visible',
			buttonLeft: 50,
			buttonWidth: 100,
			initialScroll: 100,
			expectedScroll: 100
		}
	])('should position the selected tab when it is $description', ({ buttonLeft, buttonWidth, initialScroll, expectedScroll }) => {
		resize(288, 200, 600);

		vi.spyOn(list, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 44));

		vi.spyOn(buttons[1], 'getBoundingClientRect').mockReturnValue(new DOMRect(buttonLeft, 0, buttonWidth, 44));

		list.scrollLeft = initialScroll;

		buttons[1].click();
		fixture.detectChanges();

		expect(list.scrollLeft).toBe(expectedScroll);
	});

	it('should update the indicator position and width when selecting another tab', () => {
		Object.defineProperties(buttons[0], {
			offsetLeft: { configurable: true, value: 0 },
			offsetWidth: { configurable: true, value: 100 }
		});

		Object.defineProperties(buttons[1], {
			offsetLeft: { configurable: true, value: 100 },
			offsetWidth: { configurable: true, value: 150 }
		});

		ResizeObserverMock.resize(buttons[0], 100);
		fixture.detectChanges();

		const indicator = element.querySelector<HTMLElement>('.tab-indicator');

		assert(indicator);

		expect(indicator.style.transform).toBe('translateX(0px) scaleX(100)');

		buttons[1].click();
		fixture.detectChanges();
		fixture.detectChanges();

		expect(indicator.style.transform).toBe('translateX(100px) scaleX(150)');
	});
});
