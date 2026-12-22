/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { PaintNfcTag, PaintNfcTagUpdate } from '@application-platform/shared-paint';
import type { NfcStatus } from '@application-platform/stream-suite-paint-protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';

import { NfcTagApiService } from './nfc-tag-api.service';

const UID = '0431D66DD72A81';
const BASE_URL = '/api/nfc';
const TAGS_URL = `${BASE_URL}/tags`;

const tag: PaintNfcTag = {
	uid: UID,
	paintId: 'citadel:21-03'
};

describe('NfcTagApiService', () => {
	let service: NfcTagApiService;
	let httpTesting: HttpTestingController;

	beforeEach(async () => {
		await setupTestingModule({
			providers: [provideHttpClient(), provideHttpClientTesting(), NfcTagApiService]
		});

		service = TestBed.inject(NfcTagApiService);

		httpTesting = TestBed.inject(HttpTestingController);
	});

	afterEach(() => {
		httpTesting.verify();
	});

	it('should retrieve the NFC reader status', () => {
		const status: NfcStatus = {
			state: 'connected',
			readerName: 'ACS ACR1552 1S CL Reader PICC 0',
			activeUid: UID,
			lastUid: UID,
			error: null
		};

		const listener = vi.fn();

		service.getStatus().subscribe(listener);

		const request = httpTesting.expectOne(`${BASE_URL}/status`);

		expect(request.request.method).toBe('GET');

		request.flush(status);

		expect(listener).toHaveBeenCalledExactlyOnceWith(status);
	});

	it('should retrieve all NFC tag associations', () => {
		const listener = vi.fn();

		service.getTags().subscribe(listener);

		const request = httpTesting.expectOne(TAGS_URL);

		expect(request.request.method).toBe('GET');
		expect(request.request.params.keys()).toEqual([]);

		request.flush([tag]);

		expect(listener).toHaveBeenCalledExactlyOnceWith([tag]);
	});

	it('should retrieve associations filtered by paint ID', () => {
		const listener = vi.fn();

		service.getTags(tag.paintId).subscribe(listener);

		const request = httpTesting.expectOne((request) => request.url === TAGS_URL && request.params.get('paintId') === tag.paintId);

		expect(request.request.method).toBe('GET');

		request.flush([tag]);

		expect(listener).toHaveBeenCalledExactlyOnceWith([tag]);
	});

	it('should retrieve an association by UID', () => {
		const listener = vi.fn();

		service.getTag(UID).subscribe(listener);

		const request = httpTesting.expectOne(`${TAGS_URL}/${UID}`);

		expect(request.request.method).toBe('GET');

		request.flush(tag);

		expect(listener).toHaveBeenCalledExactlyOnceWith(tag);
	});

	it('should encode UID path parameters', () => {
		const formattedUid = '04:31:d6:6d:d7:2a:81';

		service.getTag(formattedUid).subscribe();

		const request = httpTesting.expectOne(`${TAGS_URL}/${encodeURIComponent(formattedUid)}`);

		expect(request.request.method).toBe('GET');

		request.flush(tag);
	});

	it('should create an NFC tag association', () => {
		const listener = vi.fn();

		service.createTag(tag).subscribe(listener);

		const request = httpTesting.expectOne(TAGS_URL);

		expect(request.request.method).toBe('POST');
		expect(request.request.body).toEqual(tag);

		request.flush(tag, {
			status: 201,
			statusText: 'Created'
		});

		expect(listener).toHaveBeenCalledExactlyOnceWith(tag);
	});

	it('should update an NFC tag association', () => {
		const update: PaintNfcTagUpdate = {
			paintId: 'citadel:21-04'
		};

		const updatedTag: PaintNfcTag = {
			uid: UID,
			...update
		};

		const listener = vi.fn();

		service.updateTag(UID, update).subscribe(listener);

		const request = httpTesting.expectOne(`${TAGS_URL}/${UID}`);

		expect(request.request.method).toBe('PUT');
		expect(request.request.body).toEqual(update);

		request.flush(updatedTag);

		expect(listener).toHaveBeenCalledExactlyOnceWith(updatedTag);
	});

	it('should delete an NFC tag association', () => {
		const complete = vi.fn();

		service.deleteTag(UID).subscribe({ complete });

		const request = httpTesting.expectOne(`${TAGS_URL}/${UID}`);

		expect(request.request.method).toBe('DELETE');

		request.flush(null, {
			status: 204,
			statusText: 'No Content'
		});

		expect(complete).toHaveBeenCalledOnce();
	});

	it.each([
		[400, 'Bad Request'],
		[404, 'Not Found'],
		[409, 'Conflict'],
		[500, 'Internal Server Error']
	])('should propagate HTTP error %s', (status, statusText) => {
		const error = vi.fn();

		service.createTag(tag).subscribe({ error });

		const request = httpTesting.expectOne(TAGS_URL);

		request.flush({ message: statusText }, { status, statusText });

		expect(error).toHaveBeenCalledOnce();

		expect(error.mock.calls[0][0]).toMatchObject({ status });
	});

	it('should include the expected paint ID when updating an association', () => {
		const update: PaintNfcTagUpdate = {
			paintId: 'citadel:21-04',
			expectedPaintId: tag.paintId
		};

		service.updateTag(UID, update).subscribe();

		const request = httpTesting.expectOne(`${TAGS_URL}/${UID}`);

		expect(request.request.method).toBe('PUT');
		expect(request.request.body).toEqual(update);

		request.flush({
			uid: UID,
			paintId: update.paintId
		});
	});

	it('should include the expected paint ID when deleting an association', () => {
		const complete = vi.fn();

		service.deleteTag(UID, tag.paintId).subscribe({
			complete
		});

		const request = httpTesting.expectOne(
			(request) => request.url === `${TAGS_URL}/${UID}` && request.params.get('expectedPaintId') === tag.paintId
		);

		expect(request.request.method).toBe('DELETE');
		expect(request.request.body).toBeNull();

		request.flush(null, {
			status: 204,
			statusText: 'No Content'
		});

		expect(complete).toHaveBeenCalledOnce();
	});
});
