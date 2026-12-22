/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { PaintId, PaintNfcTag, PaintNfcTagUpdate } from '@application-platform/shared-paint';
import type { NfcStatus } from '@application-platform/stream-suite-paint-protocol';
import type { Observable } from 'rxjs';

/**
 * Provides HTTP access to NFC reader status and tag associations.
 */
@Injectable({
	providedIn: 'root'
})
export class NfcTagApiService {
	private readonly http = inject(HttpClient);

	private readonly baseUrl = '/api/nfc';
	private readonly tagsUrl = `${this.baseUrl}/tags`;

	/**
	 * Retrieves the current NFC reader status.
	 *
	 * @returns The NFC reader status.
	 */
	public getStatus(): Observable<NfcStatus> {
		return this.http.get<NfcStatus>(`${this.baseUrl}/status`);
	}

	/**
	 * Retrieves NFC tag associations, optionally filtered by paint ID.
	 *
	 * @param paintId Optional paint ID used to filter associations.
	 * @returns All matching NFC tag associations.
	 */
	public getTags(paintId?: PaintId): Observable<PaintNfcTag[]> {
		const params = paintId === undefined ? new HttpParams() : new HttpParams().set('paintId', paintId);

		return this.http.get<PaintNfcTag[]>(this.tagsUrl, { params });
	}

	/**
	 * Retrieves an NFC tag association by UID.
	 *
	 * @param uid The NFC tag UID.
	 * @returns The requested association.
	 */
	public getTag(uid: string): Observable<PaintNfcTag> {
		return this.http.get<PaintNfcTag>(this.tagUrl(uid));
	}

	/**
	 * Creates a new NFC tag association.
	 *
	 * @param tag The association to create.
	 * @returns The created association.
	 */
	public createTag(tag: PaintNfcTag): Observable<PaintNfcTag> {
		return this.http.post<PaintNfcTag>(this.tagsUrl, tag);
	}

	/**
	 * Updates the paint associated with an NFC tag.
	 *
	 * @param uid The NFC tag UID.
	 * @param update The updated association payload.
	 * @returns The updated association.
	 */
	public updateTag(uid: string, update: PaintNfcTagUpdate): Observable<PaintNfcTag> {
		return this.http.put<PaintNfcTag>(this.tagUrl(uid), update);
	}

	/**
	 * Deletes an NFC tag association.
	 *
	 * @param uid The NFC tag UID.
	 * @param expectedPaintId The expected current paint association.
	 * @returns An observable completing after deletion.
	 */
	public deleteTag(uid: string, expectedPaintId?: PaintId): Observable<void> {
		if (expectedPaintId === undefined) {
			return this.http.delete<void>(this.tagUrl(uid));
		}

		const params = new HttpParams().set('expectedPaintId', expectedPaintId);

		return this.http.delete<void>(this.tagUrl(uid), { params });
	}

	private tagUrl(uid: string): string {
		return `${this.tagsUrl}/${encodeURIComponent(uid)}`;
	}
}
