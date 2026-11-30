/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Translation } from '@jsverse/transloco';

import { setupTestingModule } from '../../../test-setup';

import { Scopes } from './scopes.enum';
import { TranslocoHttpLoader } from './transloco.loader';

describe('TranslocoHttpLoader', () => {
	let loader: TranslocoHttpLoader;
	let httpMock: HttpTestingController;

	beforeEach(async () => {
		await setupTestingModule({
			providers: [TranslocoHttpLoader]
		});

		loader = TestBed.inject(TranslocoHttpLoader);
		httpMock = TestBed.inject(HttpTestingController);
	});

	afterEach(() => {
		httpMock.verify();
	});

	it.each([
		['en', '/assets/i18n/en.json', { hello: 'Hello' }],
		['de', '/assets/i18n/de.json', { hello: 'Hallo' }]
	])('should load %s translations from %s', (lang, url, mockTranslation) => {
		loader.getTranslation(lang).subscribe((translation) => {
			expect(translation).toEqual(mockTranslation);
		});

		const req = httpMock.expectOne(url);

		expect(req.request.method).toBe('GET');

		req.flush(mockTranslation);
	});

	it('handles HTTP error when fetching translation file', async () => {
		const lang = 'en';

		const p = new Promise<void>((resolve) => {
			loader.getTranslation(lang).subscribe({
				next: (): void => fail('expected an error, not translations'),
				error: (error): void => {
					expect(error.status).toBe(404);
					resolve();
				}
			});
		});

		const req = httpMock.expectOne(`/assets/i18n/${lang}.json`);
		expect(req.request.method).toBe('GET');
		req.flush('File not found', { status: 404, statusText: 'Not Found' });
		await p;
	});

	it.each([
		[Scopes.THEME, '/assets/theme/i18n/de.json'],
		[Scopes.STARMAP_MAP, '/assets/map/i18n/de.json'],
		[Scopes.STARMAP_EDITOR, '/assets/editor/i18n/de.json'],
		[Scopes.STREAM_OVERLAY, '/assets/stream-overlay/i18n/de.json'],
		[Scopes.STREAM_DASHBOARD, '/assets/stream-dashboard/i18n/de.json']
	])('should load scope %s from %s', (scope, path) => {
		const mockTranslation: Translation = {
			title: 'Theme'
		};

		loader.getTranslation(`${scope}/de`).subscribe((translation) => {
			expect(translation).toEqual(mockTranslation);
		});

		const req = httpMock.expectOne(path);

		expect(req.request.method).toBe('GET');

		req.flush(mockTranslation);
	});
});
