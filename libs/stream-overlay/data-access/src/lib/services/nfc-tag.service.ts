/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { normalizeNfcUid, type PaintId, type PaintNfcTag, type PaintNfcTagUpdate } from '@application-platform/paint';
import { catchError, defer, EMPTY, finalize, type Observable, startWith, Subject, switchMap, tap } from 'rxjs';

import { NfcTagApiService } from './nfc-tag-api.service';
import { NfcService } from './nfc.service';

/**
 * Manages reactive NFC tag associations and synchronizes them
 * with the backend.
 */
@Injectable({
	providedIn: 'root'
})
export class NfcTagService {
	private readonly api = inject(NfcTagApiService);
	private readonly nfcService = inject(NfcService);

	private readonly refreshRequested = new Subject<boolean>();

	private readonly tagsState = signal<readonly PaintNfcTag[]>([]);

	private readonly loadingState = signal(false);
	private readonly loadedState = signal(false);
	private readonly errorState = signal<string | null>(null);

	private readonly pendingMutations = signal(0);

	public readonly tags = this.tagsState.asReadonly();
	public readonly loading = this.loadingState.asReadonly();
	public readonly loaded = this.loadedState.asReadonly();
	public readonly error = this.errorState.asReadonly();

	public readonly saving = computed(() => this.pendingMutations() > 0);

	public readonly tagsByUid = computed<ReadonlyMap<string, PaintNfcTag>>(() => {
		return new Map(this.tags().map((tag) => [tag.uid, tag]));
	});

	public readonly tagsByPaintId = computed<ReadonlyMap<PaintId, readonly PaintNfcTag[]>>(() => {
		const grouped = new Map<PaintId, PaintNfcTag[]>();

		for (const tag of this.tags()) {
			const tags = grouped.get(tag.paintId) ?? [];

			tags.push(tag);

			grouped.set(tag.paintId, tags);
		}

		return grouped;
	});

	public readonly lastScannedTag = computed(() => {
		const uid = this.nfcService.lastUid();

		return uid ? this.tagsByUid().get(uid) : undefined;
	});

	public readonly unknownTagDetected = computed(() => {
		const uid = this.nfcService.lastUid();

		return this.loaded() && !this.loading() && this.error() === null && uid !== null && !this.tagsByUid().has(uid);
	});

	public readonly available = computed(() => this.loaded() && !this.loading() && this.error() === null);

	constructor() {
		this.refreshRequested
			.pipe(
				startWith(true),
				switchMap((online) => (online ? this.loadTags() : EMPTY)),
				takeUntilDestroyed()
			)
			.subscribe();

		this.nfcService.connectionChanges$.pipe(takeUntilDestroyed()).subscribe((connected) => {
			this.loadedState.set(false);
			this.refreshRequested.next(connected);
		});
		this.nfcService.tagsChanged$.pipe(takeUntilDestroyed()).subscribe(() => {
			this.refresh();
		});
	}

	/**
	 * Reloads all NFC tag associations.
	 */
	public refresh(): void {
		this.refreshRequested.next(true);
	}

	/**
	 * Returns the currently cached association for a UID.
	 *
	 * @param uid The NFC tag UID.
	 * @returns The association or undefined.
	 */
	public findByUid(uid: string): PaintNfcTag | undefined {
		return this.tagsByUid().get(normalizeNfcUid(uid));
	}

	/**
	 * Returns the currently cached associations for a paint.
	 *
	 * @param paintId The paint ID.
	 * @returns All matching associations.
	 */
	public findByPaintId(paintId: PaintId): readonly PaintNfcTag[] {
		return this.tagsByPaintId().get(paintId) ?? [];
	}

	/**
	 * Creates a new NFC tag association.
	 *
	 * @param tag The association to create.
	 * @returns The created association.
	 */
	public createTag(tag: PaintNfcTag): Observable<PaintNfcTag> {
		return this.mutate(() => this.api.createTag(tag));
	}

	/**
	 * Updates an existing NFC tag association.
	 *
	 * @param uid The NFC tag UID.
	 * @param update The updated association payload.
	 * @returns The updated association.
	 */
	public updateTag(uid: string, update: PaintNfcTagUpdate): Observable<PaintNfcTag> {
		return this.mutate(() => this.api.updateTag(uid, update));
	}

	/**
	 * Deletes an existing NFC tag association.
	 *
	 * @param uid The NFC tag UID.
	 * @param expectedPaintId The expected current paint association.
	 * @returns An observable completing after deletion.
	 */
	public deleteTag(uid: string, expectedPaintId?: PaintId): Observable<void> {
		return this.mutate(() => this.api.deleteTag(uid, expectedPaintId));
	}

	/**
	 * Determines whether a paint has at least one NFC tag association.
	 *
	 * @param paintId The paint ID.
	 * @returns Whether the paint has an NFC tag, or undefined
	 * when association data is unavailable.
	 */
	public hasTags(paintId: PaintId): boolean | undefined {
		if (!this.available()) {
			return undefined;
		}

		return this.tagsByPaintId().has(paintId);
	}

	private loadTags(): Observable<PaintNfcTag[]> {
		return defer(() => {
			this.loadingState.set(true);
			this.errorState.set(null);

			return this.api.getTags();
		}).pipe(
			tap((tags) => {
				this.tagsState.set(tags);
				this.loadedState.set(true);
			}),
			catchError((error: unknown) => {
				this.errorState.set(this.getErrorMessage(error));

				return EMPTY;
			}),
			finalize(() => {
				this.loadingState.set(false);
			})
		);
	}

	private mutate<T>(request: () => Observable<T>): Observable<T> {
		return defer(() => {
			this.pendingMutations.update((count) => count + 1);

			return defer(request).pipe(
				tap(() => {
					this.refresh();
				}),
				finalize(() => {
					this.pendingMutations.update((count) => count - 1);
				})
			);
		});
	}

	private getErrorMessage(error: unknown): string {
		if (error instanceof HttpErrorResponse) {
			const response: unknown = error.error;

			if (response !== null && typeof response === 'object' && 'message' in response && typeof response.message === 'string') {
				return response.message;
			}

			return error.message;
		}

		if (error instanceof Error) {
			return error.message;
		}

		return 'Failed to load NFC tag associations.';
	}
}
