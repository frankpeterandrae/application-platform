/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';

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
	});

	it('should render configured tab headers', () => {
		const buttons = fixture.nativeElement.querySelectorAll('[role="tab"]');

		expect(buttons).toHaveLength(3);
		expect(buttons[0].textContent).toContain('Tab 1');
		expect(buttons[1].textContent).toContain('Tab 2');
		expect(buttons[2].textContent).toContain('Tab 3');
	});

	it('should expose tab semantics', () => {
		expect(fixture.nativeElement.querySelector('[role="tablist"]')).not.toBeNull();

		expect(fixture.nativeElement.querySelectorAll('[role="tab"]')).toHaveLength(3);
	});

	it.each([
		{ key: ' ', currentIndex: 2, expectedIndex: 2 },
		{ key: 'ArrowRight', currentIndex: 0, expectedIndex: 1 },
		{ key: 'ArrowRight', currentIndex: 2, expectedIndex: 0 },
		{ key: 'ArrowLeft', currentIndex: 1, expectedIndex: 0 },
		{ key: 'ArrowLeft', currentIndex: 0, expectedIndex: 2 },
		{ key: 'Home', currentIndex: 2, expectedIndex: 0 },
		{ key: 'End', currentIndex: 0, expectedIndex: 2 }
	])('should navigate with $key from tab $currentIndex to tab $expectedIndex', async ({ key, currentIndex, expectedIndex }) => {
		await fixture.whenStable();

		const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('[role="tab"]');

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

	it('should handle an empty tab group', async () => {
		const emptyFixture = TestBed.createComponent(TabGroupComponent);

		emptyFixture.detectChanges();
		await emptyFixture.whenStable();

		expect(emptyFixture.nativeElement.querySelectorAll('[role="tab"]')).toHaveLength(0);
	});
});
