/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Routes } from '@angular/router';

/**
 * Route configuration for the Stream Suite UI application.
 */
export const appRoutes: Routes = [
	{
		path: 'dashboard',
		data: { showNotifications: true },
		loadChildren: () => import('@application-platform/stream-suite-dashboard').then(({ dashboardRoutes }) => dashboardRoutes)
	},
	{
		path: 'overlay',
		data: { showNotifications: false },
		loadChildren: () => import('@application-platform/stream-suite-overlay').then(({ overlayRoutes }) => overlayRoutes)
	},
	{
		path: '',
		pathMatch: 'full',
		redirectTo: 'dashboard'
	}
];
