/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { PaintNfcTag } from '@application-platform/shared-paint';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';

import { NfcTagApiService } from './nfc-tag-api.service';
import { NfcTagService } from './nfc-tag.service';
import { NfcService } from './nfc.service';

const FIRST_UID = '0431D66DD72A81';
const SECOND_UID = '0431D66DD72A82';
const THIRD_UID = '0431D66DD72A83';

const FIRST_TAG: PaintNfcTag = {
	uid: FIRST_UID,
	paintId: 'citadel:21-03'
};

const SECOND_TAG: PaintNfcTag = {
	uid: SECOND_UID,
	paintId: 'citadel:21-03'
};

const THIRD_TAG: PaintNfcTag = {
	uid: THIRD_UID,
	paintId: 'citadel:21-04'
};

describe('NfcTagService', () => {
	let service: NfcTagService;

	let initialRequest: Subject<PaintNfcTag[]>;
	let tagsChanged: Subject<null>;
	const connectionChanges$ = new Subject<boolean>();

	const lastUid = signal<string | null>(null);

	const api = {
		getTags: vi.fn(),
		createTag: vi.fn(),
		updateTag: vi.fn(),
		deleteTag: vi.fn()
	};

	function completeInitialRequest(tags: PaintNfcTag[] = [FIRST_TAG, SECOND_TAG]): void {
		initialRequest.next(tags);
		initialRequest.complete();
	}

	beforeEach(async () => {
		vi.resetAllMocks();

		lastUid.set(null);

		initialRequest = new Subject<PaintNfcTag[]>();
		tagsChanged = new Subject<null>();

		api.getTags.mockReturnValue(initialRequest.asObservable());

		await setupTestingModule({
			providers: [
				NfcTagService,
				{
					provide: NfcTagApiService,
					useValue: api
				},
				{
					provide: NfcService,
					useValue: {
						connectionChanges$,
						lastUid: lastUid.asReadonly(),
						tagsChanged$: tagsChanged.asObservable()
					}
				}
			]
		});

		service = TestBed.inject(NfcTagService);
	});

	it('invalidates associations and reloads them after reconnect', () => {
		completeInitialRequest();
		connectionChanges$.next(false);
		expect(service.available()).toBe(false);
		api.getTags.mockReturnValue(of([THIRD_TAG]));
		connectionChanges$.next(true);
		expect(service.tags()).toEqual([THIRD_TAG]);
		expect(service.available()).toBe(true);
	});

	describe('initial state', () => {
		it('should load associations on creation', () => {
			expect(api.getTags).toHaveBeenCalledOnce();
		});

		it('should start in a loading state', () => {
			expect(service.loading()).toBe(true);
			expect(service.loaded()).toBe(false);
			expect(service.tags()).toEqual([]);
		});

		it('should expose successfully loaded associations', () => {
			completeInitialRequest();

			expect(service.tags()).toEqual([FIRST_TAG, SECOND_TAG]);

			expect(service.loaded()).toBe(true);
			expect(service.loading()).toBe(false);
			expect(service.error()).toBeNull();
		});

		it('should start without pending mutations', () => {
			expect(service.saving()).toBe(false);
		});

		it('should accept an empty association list', () => {
			completeInitialRequest([]);

			expect(service.tags()).toEqual([]);
			expect(service.loaded()).toBe(true);
		});
	});

	describe('association lookups', () => {
		beforeEach(() => {
			completeInitialRequest([FIRST_TAG, SECOND_TAG, THIRD_TAG]);
		});

		it('should index associations by UID', () => {
			expect(service.tagsByUid().get(FIRST_UID)).toEqual(FIRST_TAG);

			expect(service.tagsByUid().get(SECOND_UID)).toEqual(SECOND_TAG);
		});

		it('should group associations by paint ID', () => {
			expect(service.tagsByPaintId().get(FIRST_TAG.paintId)).toEqual([FIRST_TAG, SECOND_TAG]);

			expect(service.tagsByPaintId().get(THIRD_TAG.paintId)).toEqual([THIRD_TAG]);
		});

		it('should find an association by UID', () => {
			expect(service.findByUid(FIRST_UID)).toEqual(FIRST_TAG);
		});

		it('should normalize UID lookups', () => {
			expect(service.findByUid('04:31:d6:6d:d7:2a:81')).toEqual(FIRST_TAG);
		});

		it('should return undefined for an unknown UID', () => {
			expect(service.findByUid('0431D66DD72A99')).toBeUndefined();
		});

		it('should retrieve all tags associated with a paint', () => {
			expect(service.findByPaintId(FIRST_TAG.paintId)).toEqual([FIRST_TAG, SECOND_TAG]);
		});

		it('should return an empty array for an unknown paint', () => {
			expect(service.findByPaintId('unknown:1')).toEqual([]);
		});
	});

	describe('last scanned tag', () => {
		it('should expose the association of the last scanned tag', () => {
			completeInitialRequest();

			lastUid.set(FIRST_UID);

			expect(service.lastScannedTag()).toEqual(FIRST_TAG);

			expect(service.unknownTagDetected()).toBe(false);
		});

		it('should detect an unknown tag', () => {
			completeInitialRequest();

			lastUid.set(THIRD_UID);

			expect(service.lastScannedTag()).toBeUndefined();

			expect(service.unknownTagDetected()).toBe(true);
		});

		it('should not report an unknown tag before associations are loaded', () => {
			lastUid.set(FIRST_UID);

			expect(service.unknownTagDetected()).toBe(false);

			completeInitialRequest();

			expect(service.unknownTagDetected()).toBe(false);
		});

		it('should not report an unknown tag without a scanned UID', () => {
			completeInitialRequest();

			expect(service.unknownTagDetected()).toBe(false);
		});

		it('should update the scanned association after refreshing', () => {
			completeInitialRequest();

			lastUid.set(THIRD_UID);

			expect(service.unknownTagDetected()).toBe(true);

			api.getTags.mockReturnValue(of([FIRST_TAG, SECOND_TAG, THIRD_TAG]));

			service.refresh();

			expect(service.lastScannedTag()).toEqual(THIRD_TAG);

			expect(service.unknownTagDetected()).toBe(false);
		});

		it('should not report an unknown tag during refresh', () => {
			completeInitialRequest();

			lastUid.set(THIRD_UID);

			expect(service.unknownTagDetected()).toBe(true);

			api.getTags.mockReturnValue(new Subject<PaintNfcTag[]>());

			service.refresh();

			expect(service.loading()).toBe(true);
			expect(service.unknownTagDetected()).toBe(false);
		});
	});

	describe('refresh', () => {
		it('should reload associations on request', () => {
			completeInitialRequest();

			api.getTags.mockReturnValue(of([THIRD_TAG]));

			service.refresh();

			expect(api.getTags).toHaveBeenCalledTimes(2);
			expect(service.tags()).toEqual([THIRD_TAG]);
		});

		it('should reload associations after a WebSocket notification', () => {
			completeInitialRequest();

			api.getTags.mockReturnValue(of([THIRD_TAG]));

			tagsChanged.next(null);

			expect(api.getTags).toHaveBeenCalledTimes(2);
			expect(service.tags()).toEqual([THIRD_TAG]);
		});

		it('should ignore outdated HTTP responses', () => {
			const latestRequest = new Subject<PaintNfcTag[]>();

			api.getTags.mockReturnValue(latestRequest.asObservable());

			service.refresh();

			latestRequest.next([THIRD_TAG]);
			latestRequest.complete();

			initialRequest.next([FIRST_TAG]);
			initialRequest.complete();

			expect(service.tags()).toEqual([THIRD_TAG]);
		});

		it('should remain loading while the latest request is pending', () => {
			const latestRequest = new Subject<PaintNfcTag[]>();

			api.getTags.mockReturnValue(latestRequest.asObservable());

			service.refresh();

			expect(service.loading()).toBe(true);

			latestRequest.next([THIRD_TAG]);
			latestRequest.complete();

			expect(service.loading()).toBe(false);
		});

		it('should preserve existing associations when reloading fails', () => {
			completeInitialRequest();

			api.getTags.mockReturnValue(throwError(() => new Error('Load failed')));

			service.refresh();

			expect(service.tags()).toEqual([FIRST_TAG, SECOND_TAG]);

			expect(service.error()).toBe('Load failed');
			expect(service.loading()).toBe(false);
		});
	});

	describe('load errors', () => {
		it('should expose HTTP error messages returned by the server', () => {
			initialRequest.error(
				new HttpErrorResponse({
					status: 500,
					error: {
						message: 'Database unavailable'
					}
				})
			);

			expect(service.error()).toBe('Database unavailable');

			expect(service.loading()).toBe(false);
			expect(service.loaded()).toBe(false);
		});

		it('should not report unknown tags after a loading error', () => {
			lastUid.set(FIRST_UID);

			initialRequest.error(new Error('Load failed'));

			expect(service.unknownTagDetected()).toBe(false);
		});

		it('should recover after a failed request', () => {
			initialRequest.error(new Error('Load failed'));

			api.getTags.mockReturnValue(of([FIRST_TAG]));

			service.refresh();

			expect(service.tags()).toEqual([FIRST_TAG]);
			expect(service.error()).toBeNull();
			expect(service.loaded()).toBe(true);
		});
	});

	describe('createTag', () => {
		beforeEach(() => {
			completeInitialRequest();
		});

		it('should create a new association and refresh the list', () => {
			api.createTag.mockReturnValue(of(THIRD_TAG));

			api.getTags.mockReturnValue(of([FIRST_TAG, SECOND_TAG, THIRD_TAG]));

			const listener = vi.fn();

			service.createTag(THIRD_TAG).subscribe(listener);

			expect(api.createTag).toHaveBeenCalledExactlyOnceWith(THIRD_TAG);

			expect(listener).toHaveBeenCalledExactlyOnceWith(THIRD_TAG);

			expect(service.tags()).toEqual([FIRST_TAG, SECOND_TAG, THIRD_TAG]);
		});

		it('should not execute the mutation before subscription', () => {
			service.createTag(THIRD_TAG);

			expect(api.createTag).not.toHaveBeenCalled();
			expect(service.saving()).toBe(false);
		});

		it('should expose the saving state during creation', () => {
			const request = new Subject<PaintNfcTag>();

			api.createTag.mockReturnValue(request.asObservable());

			api.getTags.mockReturnValue(of([FIRST_TAG, SECOND_TAG, THIRD_TAG]));

			service.createTag(THIRD_TAG).subscribe();

			expect(service.saving()).toBe(true);

			request.next(THIRD_TAG);
			request.complete();

			expect(service.saving()).toBe(false);
		});

		it('should propagate creation errors without refreshing', () => {
			const failure = new HttpErrorResponse({
				status: 409,
				statusText: 'Conflict'
			});

			api.createTag.mockReturnValue(throwError(() => failure));

			const error = vi.fn();

			service.createTag(FIRST_TAG).subscribe({ error });

			expect(error).toHaveBeenCalledExactlyOnceWith(failure);

			expect(api.getTags).toHaveBeenCalledOnce();
			expect(service.saving()).toBe(false);

			expect(service.tags()).toEqual([FIRST_TAG, SECOND_TAG]);
		});
	});

	describe('updateTag', () => {
		it('should update an association and refresh the list', () => {
			completeInitialRequest();

			const update = {
				paintId: THIRD_TAG.paintId
			};

			const updatedTag: PaintNfcTag = {
				...FIRST_TAG,
				...update
			};

			api.updateTag.mockReturnValue(of(updatedTag));

			api.getTags.mockReturnValue(of([updatedTag, SECOND_TAG]));

			service.updateTag(FIRST_UID, update).subscribe();

			expect(api.updateTag).toHaveBeenCalledExactlyOnceWith(FIRST_UID, update);

			expect(service.findByUid(FIRST_UID)).toEqual(updatedTag);
		});

		it('should propagate update errors', () => {
			completeInitialRequest();

			api.updateTag.mockReturnValue(throwError(() => new Error('Update failed')));

			const error = vi.fn();

			service
				.updateTag(FIRST_UID, {
					paintId: THIRD_TAG.paintId
				})
				.subscribe({ error });

			expect(error).toHaveBeenCalledOnce();
			expect(service.saving()).toBe(false);
			expect(api.getTags).toHaveBeenCalledOnce();
		});
	});

	describe('deleteTag', () => {
		it('should delete an association and refresh the list', () => {
			completeInitialRequest();

			api.deleteTag.mockReturnValue(of(undefined));
			api.getTags.mockReturnValue(of([SECOND_TAG]));

			service.deleteTag(FIRST_UID, FIRST_TAG.paintId).subscribe();

			expect(api.deleteTag).toHaveBeenCalledExactlyOnceWith(FIRST_UID, FIRST_TAG.paintId);

			expect(service.tags()).toEqual([SECOND_TAG]);
		});

		it('should propagate deletion errors', () => {
			completeInitialRequest();

			api.deleteTag.mockReturnValue(throwError(() => new Error('Deletion failed')));

			const error = vi.fn();

			service.deleteTag(FIRST_UID).subscribe({ error });

			expect(error).toHaveBeenCalledOnce();
			expect(service.saving()).toBe(false);

			expect(service.tags()).toEqual([FIRST_TAG, SECOND_TAG]);
		});
	});

	describe('mutation lifecycle', () => {
		it('should remain saving while multiple mutations are pending', () => {
			completeInitialRequest();

			const firstRequest = new Subject<PaintNfcTag>();

			const secondRequest = new Subject<PaintNfcTag>();

			api.createTag.mockReturnValueOnce(firstRequest).mockReturnValueOnce(secondRequest);

			api.getTags.mockReturnValue(of([FIRST_TAG, SECOND_TAG, THIRD_TAG]));

			service.createTag(SECOND_TAG).subscribe();
			service.createTag(THIRD_TAG).subscribe();

			expect(service.saving()).toBe(true);

			firstRequest.next(SECOND_TAG);
			firstRequest.complete();

			expect(service.saving()).toBe(true);

			secondRequest.next(THIRD_TAG);
			secondRequest.complete();

			expect(service.saving()).toBe(false);
		});

		it('should clear the saving state on unsubscription', () => {
			completeInitialRequest();

			api.createTag.mockReturnValue(new Subject<PaintNfcTag>());

			const subscription = service.createTag(THIRD_TAG).subscribe();

			expect(service.saving()).toBe(true);

			subscription.unsubscribe();

			expect(service.saving()).toBe(false);
		});

		it('should unsubscribe from WebSocket changes on destruction', () => {
			completeInitialRequest();

			TestBed.resetTestingModule();

			tagsChanged.next(null);

			expect(api.getTags).toHaveBeenCalledOnce();
		});
	});

	describe('availability', () => {
		it('should be unavailable before the initial load completes', () => {
			expect(service.available()).toBe(false);
		});

		it('should be available after a successful load', () => {
			completeInitialRequest();

			expect(service.available()).toBe(true);
		});

		it('should be unavailable while refreshing', () => {
			completeInitialRequest();

			api.getTags.mockReturnValue(new Subject<PaintNfcTag[]>());

			service.refresh();

			expect(service.available()).toBe(false);
		});

		it('should be unavailable after a loading error', () => {
			initialRequest.error(new Error('Load failed'));

			expect(service.available()).toBe(false);
		});
	});

	describe('hasTags', () => {
		it('should return undefined before associations are loaded', () => {
			expect(service.hasTags(FIRST_TAG.paintId)).toBeUndefined();
		});

		it('should return true for paints with assigned tags', () => {
			completeInitialRequest();

			expect(service.hasTags(FIRST_TAG.paintId)).toBe(true);
		});

		it('should return false for paints without assigned tags', () => {
			completeInitialRequest();

			expect(service.hasTags(THIRD_TAG.paintId)).toBe(false);
		});

		it('should return false after loading an empty association list', () => {
			completeInitialRequest([]);

			expect(service.hasTags(FIRST_TAG.paintId)).toBe(false);
		});

		it('should return undefined after a failed refresh', () => {
			completeInitialRequest();

			api.getTags.mockReturnValue(throwError(() => new Error('Load failed')));

			service.refresh();

			expect(service.hasTags(FIRST_TAG.paintId)).toBeUndefined();
		});

		it('should react to association changes', () => {
			completeInitialRequest();

			expect(service.hasTags(FIRST_TAG.paintId)).toBe(true);

			api.getTags.mockReturnValue(of([THIRD_TAG]));

			service.refresh();

			expect(service.hasTags(FIRST_TAG.paintId)).toBe(false);

			expect(service.hasTags(THIRD_TAG.paintId)).toBe(true);
		});
	});
});
