/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { appRoutes } from './app.routes';

describe('appRoutes', () => {
	it.each([
		['dashboard', 'config'],
		['overlay', 'header']
	])('loads the %s feature routes', async (path, childPath) => {
		const route = appRoutes.find((item) => item.path === path);
		expect(await route?.loadChildren?.()).toEqual(expect.arrayContaining([expect.objectContaining({ path: childPath })]));
	});

	it('should define dashboard route', () => {
		expect(appRoutes).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					path: 'dashboard',
					loadChildren: expect.any(Function)
				})
			])
		);
	});

	it('should define overlay route', () => {
		expect(appRoutes).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					path: 'overlay',
					loadChildren: expect.any(Function)
				})
			])
		);
	});

	it('should redirect root route to dashboard', () => {
		expect(appRoutes).toEqual(
			expect.arrayContaining([
				{
					path: '',
					pathMatch: 'full',
					redirectTo: 'dashboard'
				}
			])
		);
	});

	it('should enable notifications for dashboard routes', () => {
		const route = appRoutes.find((item) => item.path === 'dashboard');

		expect(route?.data?.['showNotifications']).toBe(true);
	});

	it('should disable notifications for overlay routes', () => {
		const route = appRoutes.find((item) => item.path === 'overlay');

		expect(route?.data?.['showNotifications']).toBe(false);
	});
});
