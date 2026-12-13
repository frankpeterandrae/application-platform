/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { setupTestingModule } from '../../../../test-setup';

import { NotificationContainerComponent } from './notification-container.component';
import type { NotificationPosition } from './notification.model';
import { NotificationService } from './notification.service';

describe('NotificationContainerComponent', () => {
	let fixture: ComponentFixture<NotificationContainerComponent>;
	let service: NotificationService;
	let element: HTMLElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [NotificationContainerComponent]
		});

		service = TestBed.inject(NotificationService);

		fixture = TestBed.createComponent(NotificationContainerComponent);
		element = fixture.nativeElement as HTMLElement;

		fixture.detectChanges();
		await fixture.whenStable();

		vi.useFakeTimers();
	});

	afterEach(() => {
		fixture.destroy();
		service.clear();

		vi.useRealTimers();
	});

	/**
	 * Returns the notification stack for the requested position.
	 *
	 * @param position - Viewport position.
	 * @returns The matching stack element.
	 */
	function getStack(position: NotificationPosition): HTMLElement | null {
		return element.querySelector<HTMLElement>(`[data-position="${position}"]`);
	}

	/**
	 * Returns all rendered notification elements.
	 *
	 * @returns The rendered notifications.
	 */
	function getNotifications(): HTMLElement[] {
		return Array.from(element.querySelectorAll<HTMLElement>('theme-notification'));
	}

	it('renders no notifications initially', () => {
		expect(getNotifications()).toHaveLength(0);
	});

	it('hides empty notification stacks', () => {
		const stacks = element.querySelectorAll('.fpa-notification-stack-empty');

		expect(stacks).toHaveLength(6);
	});

	it('renders notifications created through the service', () => {
		service.success('First notification');
		service.info('Second notification');

		fixture.detectChanges();

		const notifications = getNotifications();

		expect(notifications).toHaveLength(2);
		expect(notifications[0].textContent).toContain('First notification');
		expect(notifications[1].textContent).toContain('Second notification');
	});

	it.each(['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const)(
		'renders notifications at %s',
		(position) => {
			service.info('Position test', { position });

			fixture.detectChanges();

			const stack = getStack(position);

			expect(stack?.querySelectorAll('theme-notification')).toHaveLength(1);
			expect(stack?.textContent).toContain('Position test');

			expect(stack?.classList.contains('fpa-notification-stack-empty')).toBe(false);
		}
	);

	it('groups notifications by their position', () => {
		service.success('First', { position: 'top-right' });
		service.info('Second', { position: 'bottom-left' });
		service.warning('Third', { position: 'top-right' });

		fixture.detectChanges();

		expect(getStack('top-right')?.querySelectorAll('theme-notification')).toHaveLength(2);

		expect(getStack('bottom-left')?.querySelectorAll('theme-notification')).toHaveLength(1);
	});

	it('dismisses only the selected notification', () => {
		const first = service.success('First');
		const second = service.info('Second');

		fixture.detectChanges();

		getNotifications()[0].querySelector('button')?.click();

		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);
		expect(getNotifications()[0].textContent).toContain('Second');

		expect(service.notifications().some((notification) => notification.id === first)).toBe(false);

		expect(service.notifications()[0].id).toBe(second);
	});

	it('removes expired notifications from the DOM and state', () => {
		service.success('Temporary');

		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);

		vi.advanceTimersByTime(4000);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(0);
		expect(service.notifications()).toHaveLength(0);
	});

	it('keeps persistent notifications until dismissed', () => {
		service.error('Persistent');

		fixture.detectChanges();

		vi.advanceTimersByTime(60000);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);

		getNotifications()[0].querySelector('button')?.click();

		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(0);
		expect(service.notifications()).toHaveLength(0);
	});

	it('pauses expiration while the notification is hovered', () => {
		service.info('Hover test');

		fixture.detectChanges();

		vi.advanceTimersByTime(1000);

		const notification = getNotifications()[0];

		notification.dispatchEvent(new MouseEvent('mouseenter'));

		vi.advanceTimersByTime(10000);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);

		notification.dispatchEvent(new MouseEvent('mouseleave'));

		vi.advanceTimersByTime(2999);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);

		vi.advanceTimersByTime(1);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(0);
	});

	it('pauses expiration while the close button has focus', () => {
		service.info('Focus test');

		fixture.detectChanges();

		vi.advanceTimersByTime(1000);

		const button = getNotifications()[0].querySelector('button');

		button?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

		vi.advanceTimersByTime(10000);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);

		button?.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

		vi.advanceTimersByTime(3000);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(0);
	});

	it('preserves existing notification elements when adding notifications', () => {
		service.info('First');

		fixture.detectChanges();

		const firstElement = getNotifications()[0];

		service.success('Second');

		fixture.detectChanges();

		expect(getNotifications()[0]).toBe(firstElement);
	});

	it('provides a translated accessible close label', () => {
		service.info('Accessible notification');

		fixture.detectChanges();

		const button = getNotifications()[0].querySelector('button');

		expect(button?.getAttribute('aria-label')).toBe('Close notification');
	});

	it('clears notifications when the container is destroyed', () => {
		service.success('Temporary');
		service.error('Persistent');

		fixture.detectChanges();
		fixture.destroy();

		expect(service.notifications()).toHaveLength(0);

		vi.advanceTimersByTime(60000);

		expect(service.notifications()).toHaveLength(0);
	});

	it('clears paused notifications when the container is destroyed', () => {
		const id = service.info('Paused');

		service.pause(id);

		fixture.detectChanges();
		fixture.destroy();

		expect(service.notifications()).toHaveLength(0);

		service.resume(id);

		vi.advanceTimersByTime(60000);

		expect(service.notifications()).toHaveLength(0);
	});
});
