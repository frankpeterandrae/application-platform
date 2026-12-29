/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { InteractivityChecker } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';

import { MenuItemDirective } from './menu-item.directive';
import { MenuComponent } from './menu.component';

@Component({
	imports: [MenuComponent, MenuItemDirective],
	template: `
		<theme-menu label="Navigation" (closed)="onClosed()">
			@for (item of items(); track item) {
				<button themeMenuItem type="button" [disabled]="disabled()" [closeOnClick]="closeOnClick()" (click)="onAction(item)">
					{{ item }}
				</button>
			}

			<a themeMenuItem href="#profile">Profile</a>
		</theme-menu>
	`
})
class TestHostComponent {
	public readonly items = signal(['Home', 'Settings']);

	public readonly disabled = signal(false);

	public readonly onAction = vi.fn();

	public readonly closeOnClick = signal(true);

	public readonly onClosed = vi.fn();
}

describe('MenuComponent', () => {
	let fixture: ComponentFixture<TestHostComponent>;
	let overlayContainer: HTMLElement;
	let trigger: HTMLButtonElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [TestHostComponent]
		});

		vi.spyOn(TestBed.inject(InteractivityChecker), 'isTabbable').mockImplementation(
			(element: HTMLElement) => !element.matches(':disabled') && element.tabIndex >= 0
		);

		fixture = TestBed.createComponent(TestHostComponent);
		fixture.detectChanges();

		overlayContainer = TestBed.inject(OverlayContainer).getContainerElement();

		trigger = fixture.nativeElement.querySelector('.fpa-menu-trigger');
	});

	it('should initially render a closed menu', () => {
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(overlayContainer.querySelector('.fpa-menu-panel')).toBeNull();
	});

	it('should use the label as fallback trigger content', () => {
		expect(trigger.textContent?.trim()).toBe('Navigation');
		expect(trigger.getAttribute('aria-label')).toBe('Navigation');
	});

	it('should open the menu when clicking the trigger', () => {
		trigger.click();
		fixture.detectChanges();

		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(overlayContainer.querySelector('.fpa-menu-panel')).not.toBeNull();
	});

	it('should render projected menu items', () => {
		trigger.click();
		fixture.detectChanges();

		const items = overlayContainer.querySelectorAll('button');

		expect(items).toHaveLength(2);
		expect(items[0].textContent?.trim()).toBe('Home');
		expect(items[1].textContent?.trim()).toBe('Settings');
	});

	it('should update projected items while the menu is open', () => {
		trigger.click();
		fixture.detectChanges();

		fixture.componentInstance.items.set(['Home', 'Settings', 'Profile']);
		fixture.detectChanges();

		const items = overlayContainer.querySelectorAll('button');

		expect(items).toHaveLength(3);
		expect(items[2].textContent?.trim()).toBe('Profile');
	});

	it('should remove projected items while the menu is open', () => {
		trigger.click();
		fixture.detectChanges();

		fixture.componentInstance.items.set(['Settings']);
		fixture.detectChanges();

		const items = overlayContainer.querySelectorAll('button');

		expect(items).toHaveLength(1);
		expect(items[0].textContent?.trim()).toBe('Settings');
	});

	it('should close the menu when clicking the trigger again', () => {
		trigger.click();
		fixture.detectChanges();

		trigger.click();
		fixture.detectChanges();

		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(overlayContainer.querySelector('.fpa-menu-panel')).toBeNull();
	});

	it('should remove the overlay when the component is destroyed', () => {
		trigger.click();
		fixture.detectChanges();

		fixture.destroy();

		expect(overlayContainer.querySelector('.fpa-menu-panel')).toBeNull();
	});

	it('should apply the menu item class to buttons and links', () => {
		trigger.click();
		fixture.detectChanges();

		const items = overlayContainer.querySelectorAll('.fpa-menu-item');

		expect(items).toHaveLength(3);
	});

	it('should close the menu after selecting an action', () => {
		trigger.click();
		fixture.detectChanges();

		const button = overlayContainer.querySelector('button')!;

		button.click();
		fixture.detectChanges();

		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(overlayContainer.querySelector('.fpa-menu-panel')).toBeNull();
	});

	it('should execute the selected action exactly once', () => {
		trigger.click();
		fixture.detectChanges();

		const button = overlayContainer.querySelector('button')!;

		button.click();
		fixture.detectChanges();

		expect(fixture.componentInstance.onAction).toHaveBeenCalledTimes(1);
		expect(fixture.componentInstance.onAction).toHaveBeenCalledWith('Home');
	});

	it('should close the menu after selecting a link', () => {
		trigger.click();
		fixture.detectChanges();

		const link = overlayContainer.querySelector('a')!;

		link.click();
		fixture.detectChanges();

		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(overlayContainer.querySelector('.fpa-menu-panel')).toBeNull();
	});

	it('should keep the menu open when clicking a disabled action', () => {
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();

		trigger.click();
		fixture.detectChanges();

		const button = overlayContainer.querySelector('button')!;

		button.click();
		fixture.detectChanges();

		expect(fixture.componentInstance.onAction).not.toHaveBeenCalled();
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});

	it('should close the menu after selecting a dynamically added item', () => {
		trigger.click();
		fixture.detectChanges();

		fixture.componentInstance.items.set(['Home', 'Settings', 'Logout']);
		fixture.detectChanges();

		const buttons = overlayContainer.querySelectorAll('button');

		buttons[2].click();
		fixture.detectChanges();

		expect(fixture.componentInstance.onAction).toHaveBeenCalledWith('Logout');
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
	});

	it('should focus the first available item when opening the menu', async () => {
		trigger.click();
		fixture.detectChanges();
		await fixture.whenStable();

		const first = overlayContainer.querySelector('button');

		expect(document.activeElement).toBe(first);
	});

	it('should skip disabled items when opening the menu', async () => {
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();

		trigger.click();
		fixture.detectChanges();
		await fixture.whenStable();

		const link = overlayContainer.querySelector('a');

		expect(document.activeElement).toBe(link);
	});

	it('should close the menu and restore focus on Escape', async () => {
		trigger.click();
		fixture.detectChanges();
		await fixture.whenStable();

		const first = overlayContainer.querySelector('button')!;

		first.dispatchEvent(
			new KeyboardEvent('keydown', {
				key: 'Escape',
				bubbles: true,
				cancelable: true
			})
		);

		fixture.detectChanges();

		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(trigger);
	});

	it('should restore focus when navigating backwards from the first item', async () => {
		trigger.click();
		fixture.detectChanges();
		await fixture.whenStable();

		const first = overlayContainer.querySelector('button')!;

		const event = new KeyboardEvent('keydown', {
			key: 'Tab',
			shiftKey: true,
			bubbles: true,
			cancelable: true
		});

		first.dispatchEvent(event);
		fixture.detectChanges();

		expect(event.defaultPrevented).toBe(true);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(trigger);
	});

	it('should keep the menu open when navigating between items', async () => {
		trigger.click();
		fixture.detectChanges();
		await fixture.whenStable();

		const first = overlayContainer.querySelector('button')!;

		const event = new KeyboardEvent('keydown', {
			key: 'Tab',
			bubbles: true,
			cancelable: true
		});

		first.dispatchEvent(event);
		fixture.detectChanges();

		expect(event.defaultPrevented).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});

	it('should allow forward tab navigation after the last item', async () => {
		trigger.click();
		fixture.detectChanges();
		await fixture.whenStable();

		const last = overlayContainer.querySelector('a')!;

		last.focus();

		const event = new KeyboardEvent('keydown', {
			key: 'Tab',
			bubbles: true,
			cancelable: true
		});

		last.dispatchEvent(event);
		fixture.detectChanges();

		expect(event.defaultPrevented).toBe(false);
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
	});

	it('should restore focus after selecting a focused action', async () => {
		trigger.click();
		fixture.detectChanges();
		await fixture.whenStable();

		const first = overlayContainer.querySelector('button')!;

		first.focus();
		first.click();
		fixture.detectChanges();

		expect(document.activeElement).toBe(trigger);
	});

	it('should preserve focus on an outside button', async () => {
		const outsideButton = document.createElement('button');
		document.body.appendChild(outsideButton);

		try {
			trigger.click();
			fixture.detectChanges();
			await fixture.whenStable();

			outsideButton.focus();
			outsideButton.click();
			fixture.detectChanges();

			expect(trigger.getAttribute('aria-expanded')).toBe('false');
			expect(document.activeElement).toBe(outsideButton);
		} finally {
			outsideButton.remove();
		}
	});

	it('should keep the menu open when closeOnClick is disabled', () => {
		fixture.componentInstance.closeOnClick.set(false);

		trigger.click();
		fixture.detectChanges();

		const button = overlayContainer.querySelector('button') as HTMLButtonElement;

		button.click();
		fixture.detectChanges();

		expect(fixture.componentInstance.onAction).toHaveBeenCalledExactlyOnceWith('Home');
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
		expect(overlayContainer.querySelector('.fpa-menu-panel')).not.toBeNull();
		expect(fixture.componentInstance.onClosed).not.toHaveBeenCalled();
	});

	it('should emit closed exactly once when selecting an action', () => {
		trigger.click();
		fixture.detectChanges();

		const button = overlayContainer.querySelector('button') as HTMLButtonElement;

		button.click();
		fixture.detectChanges();

		expect(fixture.componentInstance.onClosed).toHaveBeenCalledTimes(1);
	});

	it('should emit closed exactly once when toggling the menu closed', () => {
		trigger.click();
		fixture.detectChanges();

		expect(fixture.componentInstance.onClosed).not.toHaveBeenCalled();

		trigger.click();
		fixture.detectChanges();

		expect(fixture.componentInstance.onClosed).toHaveBeenCalledTimes(1);
	});

	it('should emit closed again after reopening the menu', () => {
		for (let index = 0; index < 2; index++) {
			trigger.click();
			fixture.detectChanges();

			trigger.click();
			fixture.detectChanges();
		}

		expect(fixture.componentInstance.onClosed).toHaveBeenCalledTimes(2);
	});
});
