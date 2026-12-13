/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideLocationMocks } from '@angular/common/testing';
import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NotificationService } from '@application-platform/shared/ui-theme';

import { setupTestingModule } from '../test-setup';

import { AppComponent } from './app.component';

@Component({
	template: ''
})
class TestRouteComponent {}

describe('AppComponent', () => {
	let fixture: ComponentFixture<AppComponent>;
	let router: Router;
	let notificationService: NotificationService;
	let element: HTMLElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [AppComponent],
			providers: [
				provideLocationMocks(),
				provideRouter([
					{
						path: 'dashboard',
						data: { showNotifications: true },
						children: [
							{
								path: 'paint-editor',
								component: TestRouteComponent
							},
							{
								path: 'config',
								component: TestRouteComponent
							}
						]
					},
					{
						path: 'overlay',
						data: { showNotifications: false },
						children: [
							{
								path: 'header',
								component: TestRouteComponent
							}
						]
					},
					{
						path: '',
						pathMatch: 'full',
						redirectTo: 'dashboard/paint-editor'
					}
				])
			]
		});

		router = TestBed.inject(Router);
		notificationService = TestBed.inject(NotificationService);

		fixture = TestBed.createComponent(AppComponent);
		element = fixture.nativeElement as HTMLElement;

		fixture.detectChanges();
	});

	/**
	 * Navigates to the requested route and updates the fixture.
	 *
	 * @param url - Target route.
	 */
	async function navigate(url: string): Promise<void> {
		await router.navigateByUrl(url);

		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
	}

	/**
	 * Returns the active notification container.
	 *
	 * @returns The container or null when notifications are disabled.
	 */
	function getNotificationContainer(): HTMLElement | null {
		return element.querySelector<HTMLElement>('theme-notification-container');
	}

	it('should create', () => {
		expect(fixture.componentInstance).toBeTruthy();
	});

	it('should render the router outlet', () => {
		expect(element.querySelector('router-outlet')).not.toBeNull();
	});

	it('should render exactly one notification container in dashboard routes', async () => {
		await navigate('/dashboard/paint-editor');

		expect(element.querySelectorAll('theme-notification-container')).toHaveLength(1);
	});

	it('should not render notifications in overlay routes', async () => {
		await navigate('/overlay/header');

		expect(getNotificationContainer()).toBeNull();
	});

	it('should enable notifications after redirecting to the dashboard', async () => {
		await navigate('/');

		expect(getNotificationContainer()).not.toBeNull();
	});

	it('should preserve the notification container between dashboard routes', async () => {
		await navigate('/dashboard/paint-editor');

		const container = getNotificationContainer();

		expect(container).not.toBeNull();

		await navigate('/dashboard/config');

		expect(getNotificationContainer()).toBe(container);
	});

	it('should preserve notifications between dashboard routes', async () => {
		await navigate('/dashboard/paint-editor');

		const id = notificationService.error('Persistent notification');

		await navigate('/dashboard/config');

		expect(notificationService.notifications()).toEqual([expect.objectContaining({ id })]);
	});

	it('should clear notifications when leaving the dashboard', async () => {
		await navigate('/dashboard/paint-editor');

		notificationService.error('Persistent notification');

		await navigate('/overlay/header');

		expect(getNotificationContainer()).toBeNull();
		expect(notificationService.notifications()).toHaveLength(0);
	});

	it('should restore the notification container when returning to the dashboard', async () => {
		await navigate('/dashboard/paint-editor');
		await navigate('/overlay/header');
		await navigate('/dashboard/config');

		expect(getNotificationContainer()).not.toBeNull();
	});
});
