/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { setupTestingModule } from '../../../../test-setup';

import { NotificationComponent } from './notification.component';
import type { NotificationData } from './notification.model';

describe('NotificationComponent', () => {
	let fixture: ComponentFixture<NotificationComponent>;
	let component: NotificationComponent;
	let element: HTMLElement;

	const notification: NotificationData = {
		id: 'notification-1',
		title: 'Database export',
		message: 'Export completed',
		tone: 'success',
		position: 'top-right',
		durationMs: 4000
	};

	beforeEach(async () => {
		await setupTestingModule({
			imports: [NotificationComponent]
		});

		fixture = TestBed.createComponent(NotificationComponent);
		component = fixture.componentInstance;
		element = fixture.nativeElement as HTMLElement;

		fixture.componentRef.setInput('notification', notification);
		fixture.componentRef.setInput('closeLabel', 'Close notification');
		fixture.detectChanges();
	});

	it('renders the notification title and message', () => {
		expect(element.textContent).toContain(notification.title);
		expect(element.textContent).toContain(notification.message);
	});

	it('renders a notification without a title', () => {
		fixture.componentRef.setInput('notification', {
			...notification,
			title: undefined
		});

		fixture.detectChanges();

		expect(element.querySelector('.fpa-notification-title')).toBeNull();
	});

	it.each([
		['info', 'status'],
		['success', 'status'],
		['warning', 'status'],
		['error', 'alert']
	] as const)('renders the %s notification', (tone, role) => {
		fixture.componentRef.setInput('notification', {
			...notification,
			tone
		});

		fixture.detectChanges();

		expect(element.getAttribute('data-tone')).toBe(tone);
		expect(element.querySelector(`[role="${role}"]`)).not.toBeNull();
	});

	it('provides an accessible close button', () => {
		const button = element.querySelector('button');

		expect(button?.getAttribute('aria-label')).toBe('Close notification');

		expect(button?.type).toBe('button');
	});

	it('emits the notification ID when dismissed', () => {
		const dismissed = vi.fn();

		component.dismissed.subscribe(dismissed);

		element.querySelector('button')?.click();

		expect(dismissed).toHaveBeenCalledExactlyOnceWith(notification.id);
	});

	it('pauses and resumes on mouse interaction', () => {
		const paused = vi.fn();
		const resumed = vi.fn();

		component.paused.subscribe(paused);
		component.resumed.subscribe(resumed);

		element.dispatchEvent(new MouseEvent('mouseenter'));

		expect(paused).toHaveBeenCalledExactlyOnceWith(notification.id);

		element.dispatchEvent(new MouseEvent('mouseleave'));

		expect(resumed).toHaveBeenCalledExactlyOnceWith(notification.id);
	});

	it('pauses and resumes on focus interaction', () => {
		const paused = vi.fn();
		const resumed = vi.fn();

		component.paused.subscribe(paused);
		component.resumed.subscribe(resumed);

		const button = element.querySelector('button');

		button?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

		expect(paused).toHaveBeenCalledExactlyOnceWith(notification.id);

		button?.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

		expect(resumed).toHaveBeenCalledExactlyOnceWith(notification.id);
	});

	it('remains paused while keyboard focus is inside', () => {
		const paused = vi.fn();
		const resumed = vi.fn();

		component.paused.subscribe(paused);
		component.resumed.subscribe(resumed);

		const button = element.querySelector('button');

		element.dispatchEvent(new MouseEvent('mouseenter'));

		button?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

		element.dispatchEvent(new MouseEvent('mouseleave'));

		expect(paused).toHaveBeenCalledTimes(1);
		expect(resumed).not.toHaveBeenCalled();

		button?.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

		expect(resumed).toHaveBeenCalledExactlyOnceWith(notification.id);
	});

	it('remains paused while the mouse is inside', () => {
		const resumed = vi.fn();

		component.resumed.subscribe(resumed);

		const button = element.querySelector('button');

		element.dispatchEvent(new MouseEvent('mouseenter'));

		button?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

		button?.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

		expect(resumed).not.toHaveBeenCalled();

		element.dispatchEvent(new MouseEvent('mouseleave'));

		expect(resumed).toHaveBeenCalledExactlyOnceWith(notification.id);
	});

	it('updates reactive notification content without replacing its elements', () => {
		const message = signal('English message');
		const title = signal('English title');

		fixture.componentRef.setInput('notification', {
			...notification,
			message,
			title
		});

		fixture.detectChanges();

		const messageElement = element.querySelector('.fpa-notification-message');

		const titleElement = element.querySelector('.fpa-notification-title');

		expect(messageElement?.textContent).toContain('English message');
		expect(titleElement?.textContent).toContain('English title');

		message.set('Deutsche Nachricht');
		title.set('Deutscher Titel');

		fixture.detectChanges();

		expect(messageElement?.textContent).toContain('Deutsche Nachricht');
		expect(titleElement?.textContent).toContain('Deutscher Titel');

		expect(element.querySelector('.fpa-notification-message')).toBe(messageElement);

		expect(element.querySelector('.fpa-notification-title')).toBe(titleElement);
	});

	it('renders a reactive title only when it is not empty', () => {
		const title = signal('');

		fixture.componentRef.setInput('notification', {
			...notification,
			title
		});

		fixture.detectChanges();

		expect(element.querySelector('.fpa-notification-title')).toBeNull();

		title.set('Notification title');

		fixture.detectChanges();

		expect(element.querySelector('.fpa-notification-title')?.textContent).toContain('Notification title');

		title.set('');

		fixture.detectChanges();

		expect(element.querySelector('.fpa-notification-title')).toBeNull();
	});
});
