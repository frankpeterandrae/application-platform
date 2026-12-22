/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { type Db, SqliteDatabase } from '@application-platform/shared-data-db';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { PaintDatabase } from './paint-database';

describe('PaintDatabase', () => {
	const schema = path.resolve(import.meta.dirname, '../schema');
	let directory: string;
	let filename: string;
	let db: Db;
	let database: PaintDatabase;

	function writeBrands(...labels: string[]): void {
		fs.writeFileSync(path.join(directory, 'paint_brand.json'), JSON.stringify(labels.map((label) => ({ id: 'brand', label }))));
	}

	function brands(): unknown[] {
		return db.prepare('SELECT label FROM paint_brand').pluck().all();
	}

	function insertRecentSelection(): void {
		db.exec(`
			INSERT INTO paint (id, brand_id, sku, name, main_color) VALUES ('p', 'brand', '1', 'Red', '#ff0000');
			INSERT INTO paint_recent_selection (paint_id) VALUES ('p');
		`);
	}

	beforeEach(() => {
		directory = fs.mkdtempSync(path.join(os.tmpdir(), 'paint-db-'));
		filename = path.join(directory, 'test.db');
		db = SqliteDatabase.open(filename);
		database = new PaintDatabase(db, directory);
		writeBrands('snapshot');
	});

	afterEach(() => {
		db.close();
		fs.rmSync(directory, { recursive: true, force: true });
	});

	it('seeds once and preserves changes without an export, including intentional deletion', () => {
		database.prepare(schema);
		expect(brands()).toEqual(['snapshot']);
		db.exec("UPDATE paint_brand SET label = 'local'");
		db.close();
		db = SqliteDatabase.open(filename);
		database = new PaintDatabase(db, directory);
		database.prepare(schema);
		expect(brands()).toEqual(['local']);
		db.exec('DELETE FROM paint_brand');
		database.prepare(schema);
		expect(brands()).toEqual([]);
		database.importSnapshot();
		expect(brands()).toEqual(['snapshot']);
	});

	it('retries initialization after a failed first import', () => {
		writeBrands('duplicate', 'duplicate');
		expect(() => database.prepare(schema)).toThrow(/UNIQUE/);
		writeBrands('fixed');
		database.prepare(schema);
		expect(brands()).toEqual(['fixed']);
	});

	it('clears recent selections on explicit import and keeps foreign keys enabled', () => {
		database.prepare(schema);
		insertRecentSelection();

		database.importSnapshot();

		expect(db.prepare('SELECT paint_id FROM paint_recent_selection').all()).toEqual([]);
		expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
	});

	it('rolls back explicit replacement and restores foreign key enforcement', () => {
		database.prepare(schema);
		insertRecentSelection();
		writeBrands('duplicate', 'duplicate');
		expect(() => database.importSnapshot()).toThrow(/UNIQUE/);
		expect(brands()).toEqual(['snapshot']);
		expect(db.prepare('SELECT paint_id FROM paint_recent_selection').pluck().all()).toEqual(['p']);
		expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
	});
});
