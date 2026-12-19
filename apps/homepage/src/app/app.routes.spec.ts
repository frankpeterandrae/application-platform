/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideLocationMocks } from '@angular/common/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { setupTestingModule } from '../test-setup';

import { appRoutes } from './app.routes';

describe('appRoutes', () => {
	beforeEach(async () => {
		await setupTestingModule({ providers: [provideRouter(appRoutes), provideLocationMocks()] });
	});

	it.each([
		['/', 'fpa-home'],
		['/paint-rack', 'fpa-color-search-container'],
		['/impressum', 'fpa-impressum'],
		['/unknown-page', 'fpa-error404']
	])('renders the page for %s', async (url, selector) => {
		const harness = await RouterTestingHarness.create(url);

		expect(harness.routeNativeElement?.matches(selector)).toBe(true);
	});
});
