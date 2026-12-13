/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it, vi } from 'vitest';

import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

describe('Stream Overlay UI entry point', () => {
	it('starts the root component with the configured application providers', async () => {
		const bootstrapApplication = vi.fn();
		vi.doMock('@angular/platform-browser', async (importOriginal) => ({
			...(await importOriginal<typeof import('@angular/platform-browser')>()),
			bootstrapApplication
		}));

		await import('./main');

		expect(bootstrapApplication).toHaveBeenCalledExactlyOnceWith(AppComponent, appConfig);
	});
});
