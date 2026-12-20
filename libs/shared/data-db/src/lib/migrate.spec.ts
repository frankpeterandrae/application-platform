/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import fs from 'node:fs';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SqliteDatabase, type Db } from './db';
import { DatabaseMigrations } from './migrate';

vi.mock('node:fs', () => ({
	default: {
		readdirSync: vi.fn(),
		readFileSync: vi.fn()
	}
}));

vi.mock('./db', () => ({
	SqliteDatabase: { transaction: vi.fn((_db: Db, fn: () => void) => fn()) }
}));

describe('DatabaseMigrations.run', () => {
	const namespace = 'paint';
	const migrationsDir = 'migrations';
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('creates migrations table before checking pending migrations', () => {
		const selectAll = vi.fn().mockReturnValue([]);
		const insertRun = vi.fn();
		const prepare = vi.fn((sql: string) => {
			if (sql.includes('SELECT id FROM migrations')) {
				return { all: selectAll };
			}
			if (sql.includes('INSERT INTO migrations')) {
				return { run: insertRun };
			}
			throw new Error(`Unexpected SQL: ${sql}`);
		});
		const exec = vi.fn();
		const db = { prepare, exec } as unknown as Db;

		vi.mocked(fs.readdirSync).mockReturnValue([] as never);

		DatabaseMigrations.run(db, migrationsDir, namespace);

		expect(exec).toHaveBeenNthCalledWith(1, expect.stringContaining('CREATE TABLE IF NOT EXISTS migrations'));
		expect(selectAll).toHaveBeenCalledTimes(1);
		expect(insertRun).not.toHaveBeenCalled();
	});

	it('applies pending migrations in sorted order and records them', () => {
		const appliedRows = [{ id: 'paint:001_initial.sql' }];
		const selectAll = vi.fn().mockReturnValue(appliedRows);
		const insertRun = vi.fn();
		const prepare = vi.fn((sql: string) => {
			if (sql.includes('SELECT id FROM migrations')) {
				return { all: selectAll };
			}
			if (sql.includes('INSERT INTO migrations')) {
				return { run: insertRun };
			}
			throw new Error(`Unexpected SQL: ${sql}`);
		});
		const exec = vi.fn();
		const db = { prepare, exec } as unknown as Db;

		vi.mocked(fs.readdirSync).mockReturnValue([
			'010_add_table.sql',
			'001_initial.sql',
			'002_seed_data.sql',
			'not-a-migration.txt'
		] as never);
		vi.mocked(fs.readFileSync).mockImplementation((filePath: unknown) => `-- ${String(filePath)}` as never);

		DatabaseMigrations.run(db, migrationsDir, namespace);

		expect(exec).toHaveBeenNthCalledWith(2, `-- ${join(migrationsDir, '002_seed_data.sql')}`);
		expect(exec).toHaveBeenNthCalledWith(3, `-- ${join(migrationsDir, '010_add_table.sql')}`);
		expect(insertRun).toHaveBeenCalledTimes(2);
		expect(insertRun).toHaveBeenNthCalledWith(1, 'paint:002_seed_data.sql', expect.any(String));
		expect(insertRun).toHaveBeenNthCalledWith(2, 'paint:010_add_table.sql', expect.any(String));
	});

	it('does not execute migration SQL when all files are already applied', () => {
		const appliedRows = [{ id: 'paint:001_initial.sql' }, { id: 'paint:002_seed_data.sql' }];
		const selectAll = vi.fn().mockReturnValue(appliedRows);
		const insertRun = vi.fn();
		const prepare = vi.fn((sql: string) => {
			if (sql.includes('SELECT id FROM migrations')) {
				return { all: selectAll };
			}
			if (sql.includes('INSERT INTO migrations')) {
				return { run: insertRun };
			}
			throw new Error(`Unexpected SQL: ${sql}`);
		});
		const exec = vi.fn();
		const db = { prepare, exec } as unknown as Db;

		vi.mocked(fs.readdirSync).mockReturnValue(['002_seed_data.sql', '001_initial.sql'] as never);

		DatabaseMigrations.run(db, migrationsDir, namespace);

		expect(exec).toHaveBeenCalledTimes(1);
		expect(insertRun).not.toHaveBeenCalled();
		expect(vi.mocked(fs.readFileSync)).not.toHaveBeenCalled();
	});

	it('runs migration application inside transaction helper', () => {
		const selectAll = vi.fn().mockReturnValue([]);
		const insertRun = vi.fn();
		const prepare = vi.fn((sql: string) => {
			if (sql.includes('SELECT id FROM migrations')) {
				return { all: selectAll };
			}
			if (sql.includes('INSERT INTO migrations')) {
				return { run: insertRun };
			}
			throw new Error(`Unexpected SQL: ${sql}`);
		});
		const exec = vi.fn();
		const db = { prepare, exec } as unknown as Db;

		vi.mocked(fs.readdirSync).mockReturnValue([] as never);

		DatabaseMigrations.run(db, migrationsDir, namespace);

		expect(vi.mocked(SqliteDatabase.transaction)).toHaveBeenCalledTimes(1);
		expect(vi.mocked(SqliteDatabase.transaction)).toHaveBeenCalledWith(db, expect.any(Function));
	});
});
