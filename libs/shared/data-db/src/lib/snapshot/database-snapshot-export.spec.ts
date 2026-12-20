/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { type Db, SqliteDatabase } from '../db';

import { DatabaseSnapshotExport } from './database-snapshot-export';

describe('DatabaseSnapshotExport.run', () => {
	let tempDir: string;
	let dataDir: string;
	let dbPath: string;
	let db: Db;

	beforeEach(() => {
		tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'database-snapshot-'));

		dataDir = path.join(tempDir, 'snapshot');
		dbPath = path.join(tempDir, 'test.db');

		db = SqliteDatabase.open(dbPath);

		db.exec(`
		CREATE TABLE paint_brand (
			id TEXT PRIMARY KEY,
			label TEXT NOT NULL
		);

		CREATE TABLE paint (
			id TEXT PRIMARY KEY,
			brand_id TEXT NOT NULL,
			sku TEXT NOT NULL,
			name TEXT NOT NULL,
			FOREIGN KEY (brand_id) REFERENCES paint_brand(id)
		);

		CREATE TABLE other_table (
			id TEXT PRIMARY KEY
		);
	`);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		db.close();

		fs.rmSync(tempDir, {
			recursive: true,
			force: true
		});
	});

	it('should export every table matching the configured prefix', () => {
		db.prepare(
			`
		INSERT INTO paint_brand (id, label)
		VALUES (?, ?)
	`
		).run('citadel', 'Citadel');

		DatabaseSnapshotExport.run(db, dataDir, {
			tablePrefix: 'paint'
		});

		expect(JSON.parse(fs.readFileSync(path.join(dataDir, 'paint_brand.json'), 'utf8'))).toEqual([
			{
				id: 'citadel',
				label: 'Citadel'
			}
		]);

		expect(fs.existsSync(path.join(dataDir, 'other_table.json'))).toBe(false);
	});

	it('should exclude explicitly disabled tables', () => {
		DatabaseSnapshotExport.run(db, dataDir, {
			tablePrefix: 'paint',
			tables: {
				paint_recent_selection: {
					export: false
				}
			}
		});

		expect(fs.existsSync(path.join(dataDir, 'paint_recent_selection.json'))).toBe(false);
	});

	it('should group configured tables into separate files', () => {
		db.prepare(
			`
		INSERT INTO paint_brand (id, label)
		VALUES (?, ?)
	`
		).run('citadel', 'Citadel');

		db.prepare(
			`
		INSERT INTO paint (id, brand_id, sku, name)
		VALUES (?, ?, ?, ?)
	`
		).run('citadel:1', 'citadel', '1', 'Abaddon Black');

		DatabaseSnapshotExport.run(db, dataDir, {
			tablePrefix: 'paint',
			tables: {
				paint: {
					groupBy: 'brand_id'
				}
			}
		});

		expect(fs.existsSync(path.join(dataDir, 'paint', 'citadel.json'))).toBe(true);
	});

	it('should replace files from an older snapshot', () => {
		fs.mkdirSync(dataDir, { recursive: true });
		fs.writeFileSync(path.join(dataDir, 'obsolete.json'), '[]');

		DatabaseSnapshotExport.run(db, dataDir, {
			tablePrefix: 'paint'
		});

		expect(fs.existsSync(path.join(dataDir, 'obsolete.json'))).toBe(false);
		expect(fs.readdirSync(tempDir).filter((entry) => entry.startsWith('snapshot.__staging-'))).toEqual([]);
	});

	it('should preserve the existing snapshot when writing staging fails', () => {
		DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' });
		const existingFiles = fs.readdirSync(tempDir);
		db.prepare('INSERT INTO paint_brand (id, label) VALUES (?, ?)').run('citadel', 'Citadel');

		expect(() =>
			DatabaseSnapshotExport.run(db, dataDir, {
				tablePrefix: 'paint',
				tables: { paint_brand: { groupBy: 'missing_column' } }
			})
		).toThrow('invalid value for grouping column');

		expect(fs.readFileSync(path.join(dataDir, 'paint_brand.json'), 'utf8')).toBe('[]\n');
		expect(fs.readdirSync(tempDir)).toEqual(existingFiles);
	});

	it('rejects empty staging without touching the previous snapshot', () => {
		DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' });
		expect(() => DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'missing' })).toThrow('empty snapshot');
		expect(fs.existsSync(path.join(dataDir, 'paint_brand.json'))).toBe(true);
	});

	it('preserves both snapshots when the existing directory is locked', () => {
		DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' });
		const error = new Error('Locked');
		vi.spyOn(fs, 'renameSync').mockImplementationOnce(() => {
			throw error;
		});

		expect(() => DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' })).toThrow(expect.objectContaining({ cause: error }));
		expect(fs.existsSync(path.join(dataDir, 'paint_brand.json'))).toBe(true);
		expect(fs.readdirSync(tempDir).filter((entry) => entry.startsWith('snapshot.__staging-'))).toHaveLength(1);
	});

	it('restores the old snapshot and retains the new data when publication fails', () => {
		DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' });
		db.exec("INSERT INTO paint_brand VALUES ('citadel', 'Citadel')");
		const rename = fs.renameSync;
		const error = new Error('Publication failed');
		const spy = vi
			.spyOn(fs, 'renameSync')
			.mockImplementationOnce(rename)
			.mockImplementationOnce(() => {
				throw error;
			});

		expect(() => DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' })).toThrow(expect.objectContaining({ cause: error }));
		expect(fs.readFileSync(path.join(dataDir, 'paint_brand.json'), 'utf8')).toBe('[]\n');
		expect(fs.readFileSync(path.join(String(spy.mock.calls[1][0]), 'paint_brand.json'), 'utf8')).toContain('Citadel');
	});

	it('keeps both snapshots if publication and rollback fail', () => {
		DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' });
		const rename = fs.renameSync;
		const spy = vi
			.spyOn(fs, 'renameSync')
			.mockImplementationOnce(rename)
			.mockImplementation(() => {
				throw new Error('Locked');
			});

		expect(() => DatabaseSnapshotExport.run(db, dataDir, { tablePrefix: 'paint' })).toThrow(AggregateError);
		expect(fs.existsSync(path.join(String(spy.mock.calls[0][1]), 'paint_brand.json'))).toBe(true);
		expect(fs.existsSync(path.join(String(spy.mock.calls[1][0]), 'paint_brand.json'))).toBe(true);
	});
});
