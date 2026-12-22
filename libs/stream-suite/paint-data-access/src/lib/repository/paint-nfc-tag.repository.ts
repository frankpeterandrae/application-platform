/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Db } from '@application-platform/shared-data-db';
import { NfcUid, type PaintId, type PaintNfcTag } from '@application-platform/shared-paint';

import type { PaintSnapshotService } from '../services/paint-snapshot.service';

interface PaintNfcTagRow {
	uid: string;
	paint_id: PaintId;
}

/**
 * Provides persistence operations for paint NFC tag associations.
 */
export class PaintNfcTagRepository {
	constructor(
		private readonly db: Db,
		private readonly paintSnapshotService: PaintSnapshotService
	) {}

	/**
	 * Retrieves all NFC tag associations.
	 *
	 * @returns All NFC tag associations ordered by UID.
	 */
	public findAll(): PaintNfcTag[] {
		const rows = this.db
			.prepare(
				`
				SELECT uid, paint_id
				FROM paint_nfc_tag
				ORDER BY uid
			`
			)
			.all() as PaintNfcTagRow[];

		return rows.map((row) => this.mapRow(row));
	}

	/**
	 * Finds an NFC tag association by its UID.
	 *
	 * @param uid The NFC tag UID.
	 * @returns The association or undefined if not found.
	 */
	public findByUid(uid: string): PaintNfcTag | undefined {
		const row = this.db
			.prepare(
				`
				SELECT uid, paint_id
				FROM paint_nfc_tag
				WHERE uid = ?
			`
			)
			.get(NfcUid.normalize(uid)) as PaintNfcTagRow | undefined;

		return row ? this.mapRow(row) : undefined;
	}

	/**
	 * Retrieves all NFC tags associated with a paint.
	 *
	 * @param paintId The paint ID.
	 * @returns All matching NFC tag associations.
	 */
	public findByPaintId(paintId: PaintId): PaintNfcTag[] {
		const rows = this.db
			.prepare(
				`
				SELECT uid, paint_id
				FROM paint_nfc_tag
				WHERE paint_id = ?
				ORDER BY uid
			`
			)
			.all(paintId) as PaintNfcTagRow[];

		return rows.map((row) => this.mapRow(row));
	}

	/**
	 * Creates a new NFC tag association.
	 *
	 * @param tag The NFC tag association to create.
	 */
	public insert(tag: PaintNfcTag): void {
		this.db
			.prepare(
				`
				INSERT INTO paint_nfc_tag (uid, paint_id)
				VALUES (?, ?)
			`
			)
			.run(NfcUid.normalize(tag.uid), tag.paintId);

		this.paintSnapshotService.markDirty();
	}

	/**
	 * Updates the paint associated with an existing NFC tag.
	 *
	 * @param tag The updated NFC tag association.
	 */
	public update(tag: PaintNfcTag): void {
		const uid = NfcUid.normalize(tag.uid);
		const result = this.db
			.prepare(
				`
				UPDATE paint_nfc_tag
				SET paint_id = ?
				WHERE uid = ?
			`
			)
			.run(tag.paintId, uid);
		if (result.changes === 0) {
			throw new Error(`Paint NFC tag not found: ${uid}`);
		}

		this.paintSnapshotService.markDirty();
	}

	/**
	 * Deletes an NFC tag association.
	 *
	 * @param uid The NFC tag UID.
	 */
	public delete(uid: string): void {
		const normalizedUid = NfcUid.normalize(uid);
		const result = this.db
			.prepare(
				`
            	DELETE
            	FROM paint_nfc_tag
            	WHERE uid = ?
			`
			)
			.run(normalizedUid);

		if (result.changes === 0) {
			throw new Error(`Paint NFC tag not found: ${normalizedUid}`);
		}

		this.paintSnapshotService.markDirty();
	}

	/**
	 * Deletes all NFC tag associations.
	 */
	public deleteAll(): void {
		this.db.prepare('DELETE FROM paint_nfc_tag').run();
		this.paintSnapshotService.markDirty();
	}

	private mapRow(row: PaintNfcTagRow): PaintNfcTag {
		return {
			uid: row.uid,
			paintId: row.paint_id
		};
	}
}
