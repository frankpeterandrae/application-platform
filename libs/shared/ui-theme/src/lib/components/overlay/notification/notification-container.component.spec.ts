/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Scopes } from '@application-platform/shared-ui';
import { TranslocoService } from '@jsverse/transloco';

import { setupTestingModule } from '../../../../test-setup';
import { i18nTextModules } from '../../../i18n/i18n';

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

	it('renders no notifications and hides empty stacks initially', () => {
		expect(getNotifications()).toHaveLength(0);

		expect(element.querySelectorAll('.fpa-notification-stack-empty')).toHaveLength(6);
	});

	it('renders notifications grouped by position in activation order', () => {
		service.success('First', { position: 'top-right' });
		service.info('Second', { position: 'bottom-left' });
		service.warning('Third', { position: 'top-right' });

		fixture.detectChanges();

		const topRight = getStack('top-right');
		const bottomLeft = getStack('bottom-left');

		const notifications = topRight?.querySelectorAll('theme-notification');

		expect(getNotifications()).toHaveLength(3);

		expect(notifications).toHaveLength(2);
		expect(notifications?.[0].textContent).toContain('First');
		expect(notifications?.[1].textContent).toContain('Third');

		expect(bottomLeft?.querySelectorAll('theme-notification')).toHaveLength(1);

		expect(bottomLeft?.textContent).toContain('Second');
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

	it('clears all notifications and releases their resources when destroyed', () => {
		const temporaryCleanup = vi.fn();
		const pausedCleanup = vi.fn();
		const persistentCleanup = vi.fn();

		service.show('success', 'Temporary', {}, temporaryCleanup);

		const pausedId = service.show('warning', 'Paused', {}, pausedCleanup);

		service.pause(pausedId);

		service.show('error', 'Persistent', {}, persistentCleanup);

		fixture.detectChanges();
		fixture.destroy();

		expect(service.notifications()).toHaveLength(0);

		expect(temporaryCleanup).toHaveBeenCalledOnce();
		expect(pausedCleanup).toHaveBeenCalledOnce();
		expect(persistentCleanup).toHaveBeenCalledOnce();

		service.resume(pausedId);

		vi.advanceTimersByTime(60000);

		expect(service.notifications()).toHaveLength(0);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('updates translated notifications while preserving their identity and pause state', () => {
		const translocoService = TestBed.inject(TranslocoService);

		const texts = i18nTextModules['shared-ui-theme'];

		const id = service.info(
			{
				key: texts.NotificationContainerComponent.lbl.CloseNotification,
				scope: Scopes.THEME
			},
			{
				title: {
					key: texts.LanguageToggleComponent.lbl.SwitchToEnglish,
					scope: Scopes.THEME
				}
			}
		);

		TestBed.tick();
		fixture.detectChanges();

		const notification = getNotifications()[0];

		expect(notification.textContent).toContain('Close notification');
		expect(notification.textContent).toContain('Switch to English');

		expect(notification.querySelector('button')?.getAttribute('aria-label')).toBe('Close notification');

		vi.advanceTimersByTime(1500);

		notification.dispatchEvent(new MouseEvent('mouseenter'));

		translocoService.setActiveLang('de');

		TestBed.tick();
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);
		expect(getNotifications()[0]).toBe(notification);

		expect(service.notifications()[0].id).toBe(id);

		expect(notification.textContent).toContain('Benachrichtigung schließen');

		expect(notification.textContent).toContain('Zu Englisch wechseln');

		expect(notification.querySelector('button')?.getAttribute('aria-label')).toBe('Benachrichtigung schließen');

		vi.advanceTimersByTime(10000);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);

		notification.dispatchEvent(new MouseEvent('mouseleave'));

		vi.advanceTimersByTime(2499);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(1);

		vi.advanceTimersByTime(1);
		fixture.detectChanges();

		expect(getNotifications()).toHaveLength(0);
	});
});
