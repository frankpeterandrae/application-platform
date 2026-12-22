/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type Db, DatabaseSnapshotExport, DatabaseSnapshotImport } from '@application-platform/shared-data-db';
import type { PaintNfcTag } from '@application-platform/shared-paint';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { paintSnapshotConfig } from '../services/paint-snapshot.config';
import type { PaintSnapshotService } from '../services/paint-snapshot.service';

import { PaintNfcTagRepository } from './paint-nfc-tag.repository';

const schemaDir = 'libs/stream-overlay/paint-data-access/src/lib/schema';

const migration = readFileSync(join(schemaDir, '006_paint_nfc_tag.sql'), 'utf8');

const FIRST_UID = '0431D66DD72A81';
const SECOND_UID = '0431D66DD72A82';

const FIRST_TAG: PaintNfcTag = {
	uid: FIRST_UID,
	paintId: 'citadel:21-03'
};

const SECOND_TAG: PaintNfcTag = {
	uid: SECOND_UID,
	paintId: 'citadel:21-03'
};

const OTHER_PAINT_ID = 'citadel:21-04';

describe('PaintNfcTagRepository', () => {
	let db: Db;
	let repository: PaintNfcTagRepository;

	const markDirty = vi.fn();

	beforeEach(() => {
		db = new Database(':memory:');
		db.pragma('foreign_keys = ON');

		db.exec(`
			CREATE TABLE paint (
				id TEXT PRIMARY KEY NOT NULL
			);

			INSERT INTO paint (id)
			VALUES
				('citadel:21-03'),
				('citadel:21-04');
		`);

		db.exec(migration);

		const paintSnapshotService = {
			markDirty
		} as unknown as PaintSnapshotService;

		repository = new PaintNfcTagRepository(db, paintSnapshotService);

		markDirty.mockClear();
	});

	afterEach(() => {
		db.close();
	});

	describe('findAll', () => {
		it('should return an empty array without associations', () => {
			expect(repository.findAll()).toEqual([]);
		});

		it('should return associations ordered by UID', () => {
			repository.insert(SECOND_TAG);
			repository.insert(FIRST_TAG);

			expect(repository.findAll()).toEqual([FIRST_TAG, SECOND_TAG]);
		});
	});

	describe('findByUid', () => {
		it('should find an existing association', () => {
			repository.insert(FIRST_TAG);

			expect(repository.findByUid(FIRST_UID)).toEqual(FIRST_TAG);
		});

		it('should return undefined for an unknown tag', () => {
			expect(repository.findByUid(FIRST_UID)).toBeUndefined();
		});

		it('should normalize the requested UID', () => {
			repository.insert(FIRST_TAG);

			expect(repository.findByUid('04:31:d6:6d:d7:2a:81')).toEqual(FIRST_TAG);
		});
	});

	describe('findByPaintId', () => {
		it('should return all tags associated with a paint', () => {
			repository.insert(FIRST_TAG);
			repository.insert(SECOND_TAG);

			expect(repository.findByPaintId(FIRST_TAG.paintId)).toEqual([FIRST_TAG, SECOND_TAG]);
		});

		it('should exclude tags associated with other paints', () => {
			repository.insert(FIRST_TAG);
			repository.insert({
				...SECOND_TAG,
				paintId: OTHER_PAINT_ID
			});

			expect(repository.findByPaintId(FIRST_TAG.paintId)).toEqual([FIRST_TAG]);
		});

		it('should return an empty array for an unknown paint', () => {
			expect(repository.findByPaintId('unknown:1')).toEqual([]);
		});
	});

	describe('insert', () => {
		it('should create an association', () => {
			repository.insert(FIRST_TAG);

			expect(repository.findByUid(FIRST_UID)).toEqual(FIRST_TAG);
			expect(markDirty).toHaveBeenCalledTimes(1);
		});

		it('should normalize the UID before inserting', () => {
			repository.insert({
				...FIRST_TAG,
				uid: '04:31:d6:6d:d7:2a:81'
			});

			expect(repository.findAll()).toEqual([FIRST_TAG]);
		});

		it('should reject duplicate UIDs', () => {
			repository.insert(FIRST_TAG);
			markDirty.mockClear();

			expect(() =>
				repository.insert({
					uid: FIRST_UID.toLowerCase(),
					paintId: OTHER_PAINT_ID
				})
			).toThrow();

			expect(repository.findAll()).toEqual([FIRST_TAG]);
			expect(markDirty).not.toHaveBeenCalled();
		});

		it('should allow multiple tags for the same paint', () => {
			repository.insert(FIRST_TAG);
			repository.insert(SECOND_TAG);

			expect(repository.findAll()).toEqual([FIRST_TAG, SECOND_TAG]);
		});

		it('should reject an unknown paint', () => {
			expect(() =>
				repository.insert({
					uid: FIRST_UID,
					paintId: 'unknown:1'
				})
			).toThrow();

			expect(repository.findAll()).toEqual([]);
			expect(markDirty).not.toHaveBeenCalled();
		});

		it('should reject an invalid UID', () => {
			expect(() =>
				repository.insert({
					...FIRST_TAG,
					uid: 'INVALID'
				})
			).toThrow('Invalid NFC tag UID.');

			expect(repository.findAll()).toEqual([]);
			expect(markDirty).not.toHaveBeenCalled();
		});
	});

	describe('update', () => {
		it('should change the associated paint', () => {
			repository.insert(FIRST_TAG);
			markDirty.mockClear();

			const updatedTag: PaintNfcTag = {
				uid: FIRST_UID,
				paintId: OTHER_PAINT_ID
			};

			repository.update(updatedTag);

			expect(repository.findByUid(FIRST_UID)).toEqual(updatedTag);
			expect(markDirty).toHaveBeenCalledTimes(1);
		});

		it('should normalize the UID before updating', () => {
			repository.insert(FIRST_TAG);

			repository.update({
				uid: FIRST_UID.toLowerCase(),
				paintId: OTHER_PAINT_ID
			});

			expect(repository.findByUid(FIRST_UID)?.paintId).toBe(OTHER_PAINT_ID);
		});

		it('should reject an unknown tag', () => {
			expect(() => repository.update(FIRST_TAG)).toThrow(`Paint NFC tag not found: ${FIRST_UID}`);

			expect(markDirty).not.toHaveBeenCalled();
		});

		it('should preserve the association when updating fails', () => {
			repository.insert(FIRST_TAG);
			markDirty.mockClear();

			expect(() =>
				repository.update({
					...FIRST_TAG,
					paintId: 'unknown:1'
				})
			).toThrow();

			expect(repository.findByUid(FIRST_UID)).toEqual(FIRST_TAG);
			expect(markDirty).not.toHaveBeenCalled();
		});
	});

	describe('delete', () => {
		it('should delete an existing association', () => {
			repository.insert(FIRST_TAG);
			markDirty.mockClear();

			repository.delete(FIRST_UID);

			expect(repository.findAll()).toEqual([]);
			expect(markDirty).toHaveBeenCalledTimes(1);
		});

		it('should normalize the UID before deleting', () => {
			repository.insert(FIRST_TAG);

			repository.delete(FIRST_UID.toLowerCase());

			expect(repository.findAll()).toEqual([]);
		});

		it('should reject an unknown tag', () => {
			expect(() => repository.delete(FIRST_UID)).toThrow(`Paint NFC tag not found: ${FIRST_UID}`);

			expect(markDirty).not.toHaveBeenCalled();
		});

		it('should not delete the associated paint', () => {
			repository.insert(FIRST_TAG);
			repository.delete(FIRST_UID);

			expect(db.prepare('SELECT id FROM paint WHERE id = ?').get(FIRST_TAG.paintId)).toEqual({
				id: FIRST_TAG.paintId
			});
		});
	});

	describe('deleteAll', () => {
		it('should delete all associations', () => {
			repository.insert(FIRST_TAG);
			repository.insert(SECOND_TAG);
			markDirty.mockClear();

			repository.deleteAll();

			expect(repository.findAll()).toEqual([]);
			expect(markDirty).toHaveBeenCalledTimes(1);
		});

		it('should preserve all paints', () => {
			repository.insert(FIRST_TAG);

			repository.deleteAll();

			expect(db.prepare('SELECT id FROM paint').all()).toHaveLength(2);
		});
	});

	describe('database constraints', () => {
		it('should cascade-delete associations when a paint is deleted', () => {
			repository.insert(FIRST_TAG);
			repository.insert({
				...SECOND_TAG,
				paintId: OTHER_PAINT_ID
			});

			db.prepare('DELETE FROM paint WHERE id = ?').run(FIRST_TAG.paintId);

			expect(repository.findAll()).toEqual([
				{
					...SECOND_TAG,
					paintId: OTHER_PAINT_ID
				}
			]);
		});

		it.each(['', '123', 'INVALID', '0431d66dd72a81', '0431D66DD72A8G'])('should reject invalid database UID %s', (uid) => {
			expect(() =>
				db
					.prepare(
						`
					INSERT INTO paint_nfc_tag (uid, paint_id)
					VALUES (?, ?)
				`
					)
					.run(uid, FIRST_TAG.paintId)
			).toThrow();
		});

		it('should reject a null UID', () => {
			expect(() =>
				db
					.prepare(
						`
					INSERT INTO paint_nfc_tag (uid, paint_id)
					VALUES (?, ?)
				`
					)
					.run(null, FIRST_TAG.paintId)
			).toThrow();
		});
	});

	describe('snapshot', () => {
		// The paint table in this test suite is intentionally minimal.
		// Override its snapshot configuration while retaining the
		// production NFC tag configuration.
		const snapshotConfig = {
			...paintSnapshotConfig,
			tables: {
				...paintSnapshotConfig.tables,
				paint: {
					orderBy: ['id']
				}
			}
		};

		let directory: string;
		let dataDir: string;
		let tagFile: string;

		beforeEach(() => {
			directory = mkdtempSync(join(tmpdir(), 'paint-nfc-snapshot-'));
			dataDir = join(directory, 'snapshot');
			tagFile = join(dataDir, 'paint_nfc_tag.json');
		});

		afterEach(() => {
			rmSync(directory, {
				recursive: true,
				force: true
			});
		});

		it('should export NFC associations', () => {
			repository.insert(FIRST_TAG);

			DatabaseSnapshotExport.run(db, dataDir, snapshotConfig);

			expect(JSON.parse(readFileSync(tagFile, 'utf8'))).toEqual([
				{
					uid: FIRST_UID,
					paint_id: FIRST_TAG.paintId
				}
			]);
		});

		it('should restore NFC associations from a snapshot', () => {
			repository.insert(FIRST_TAG);
			repository.insert(SECOND_TAG);

			DatabaseSnapshotExport.run(db, dataDir, snapshotConfig);

			repository.deleteAll();

			DatabaseSnapshotImport.run(db, dataDir, snapshotConfig);

			expect(repository.findAll()).toEqual([FIRST_TAG, SECOND_TAG]);
		});

		it('should preserve associations when the tag snapshot is missing', () => {
			repository.insert(FIRST_TAG);

			DatabaseSnapshotExport.run(db, dataDir, snapshotConfig);
			rmSync(tagFile);

			DatabaseSnapshotImport.run(db, dataDir, snapshotConfig);

			expect(repository.findAll()).toEqual([FIRST_TAG]);
		});

		it('should clear associations when importing an empty snapshot', () => {
			repository.insert(FIRST_TAG);

			DatabaseSnapshotExport.run(db, dataDir, snapshotConfig);
			writeFileSync(tagFile, '[]');

			DatabaseSnapshotImport.run(db, dataDir, snapshotConfig);

			expect(repository.findAll()).toEqual([]);
		});

		it('should rollback imports with invalid paint references', () => {
			repository.insert(FIRST_TAG);

			DatabaseSnapshotExport.run(db, dataDir, snapshotConfig);

			writeFileSync(
				tagFile,
				JSON.stringify([
					{
						uid: SECOND_UID,
						paint_id: 'unknown:1'
					}
				])
			);

			expect(() => DatabaseSnapshotImport.run(db, dataDir, snapshotConfig)).toThrow('Foreign key validation failed');

			expect(repository.findAll()).toEqual([FIRST_TAG]);
		});

		it('should rollback imports with invalid UIDs', () => {
			repository.insert(FIRST_TAG);

			DatabaseSnapshotExport.run(db, dataDir, snapshotConfig);

			writeFileSync(
				tagFile,
				JSON.stringify([
					{
						uid: 'INVALID',
						paint_id: FIRST_TAG.paintId
					}
				])
			);

			expect(() => DatabaseSnapshotImport.run(db, dataDir, snapshotConfig)).toThrow();

			expect(repository.findAll()).toEqual([FIRST_TAG]);
		});

		it('should rollback imports with duplicate UIDs', () => {
			repository.insert(FIRST_TAG);

			DatabaseSnapshotExport.run(db, dataDir, snapshotConfig);

			writeFileSync(
				tagFile,
				JSON.stringify([
					{
						uid: SECOND_UID,
						paint_id: FIRST_TAG.paintId
					},
					{
						uid: SECOND_UID,
						paint_id: OTHER_PAINT_ID
					}
				])
			);

			expect(() => DatabaseSnapshotImport.run(db, dataDir, snapshotConfig)).toThrow();

			expect(repository.findAll()).toEqual([FIRST_TAG]);
		});
	});
});
