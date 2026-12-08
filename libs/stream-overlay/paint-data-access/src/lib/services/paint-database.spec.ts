/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { type Db, openDb } from '@application-platform/data-db';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { importPaintSnapshot, preparePaintDatabase } from './paint-database';

describe('paint database startup', () => {
	const schema = path.resolve(import.meta.dirname, '../schema');
	let directory: string;
	let filename: string;
	let db: Db;

	function writeBrands(...labels: string[]): void {
		fs.writeFileSync(path.join(directory, 'paint_brand.json'), JSON.stringify(labels.map((label) => ({ id: 'brand', label }))));
	}

	function brands(): unknown[] {
		return db.prepare('SELECT label FROM paint_brand').pluck().all();
	}

	beforeEach(() => {
		directory = fs.mkdtempSync(path.join(os.tmpdir(), 'paint-db-'));
		filename = path.join(directory, 'test.db');
		db = openDb(filename);
		writeBrands('snapshot');
	});

	afterEach(() => {
		db.close();
		fs.rmSync(directory, { recursive: true, force: true });
	});

	it('seeds once and preserves changes without an export, including intentional deletion', () => {
		preparePaintDatabase(db, schema, directory);
		expect(brands()).toEqual(['snapshot']);
		db.exec("UPDATE paint_brand SET label = 'local'");
		db.close();
		db = openDb(filename);
		preparePaintDatabase(db, schema, directory);
		expect(brands()).toEqual(['local']);
		db.exec('DELETE FROM paint_brand');
		preparePaintDatabase(db, schema, directory);
		expect(brands()).toEqual([]);
		importPaintSnapshot(db, directory);
		expect(brands()).toEqual(['snapshot']);
	});

	it('retries initialization after a failed first import', () => {
		writeBrands('duplicate', 'duplicate');
		expect(() => preparePaintDatabase(db, schema, directory)).toThrow(/UNIQUE/);
		writeBrands('fixed');
		preparePaintDatabase(db, schema, directory);
		expect(brands()).toEqual(['fixed']);
	});

	it('rolls back explicit replacement and restores foreign key enforcement', () => {
		preparePaintDatabase(db, schema, directory);
		db.exec(`
			INSERT INTO paint (id, brand_id, sku, name, main_color) VALUES ('p', 'brand', '1', 'Red', '#ff0000');
			INSERT INTO paint_recent_selection (paint_id) VALUES ('p');
		`);
		writeBrands('duplicate', 'duplicate');
		expect(() => importPaintSnapshot(db, directory)).toThrow(/UNIQUE/);
		expect(brands()).toEqual(['snapshot']);
		expect(db.prepare('SELECT paint_id FROM paint_recent_selection').pluck().all()).toEqual(['p']);
		expect(db.pragma('foreign_keys', { simple: true })).toBe(1);
	});
});
