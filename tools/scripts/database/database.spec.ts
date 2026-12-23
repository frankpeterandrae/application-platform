import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { SqliteDatabase } from '@application-platform/shared-data-db';
import { expect, it, vi } from 'vitest';

import { workspace } from '../test-setup';

const schema = resolve(import.meta.dirname, '../../../libs/stream-suite/paint-data-access/src/lib/schema');

function rows(sql: string) {
	const db = SqliteDatabase.open(resolve('paint.db'));
	try {
		return db.prepare(sql).pluck().all();
	} finally {
		db.close();
	}
}

it('migrates the selected database and seeds it idempotently', async () => {
	const { run } = workspace();
	vi.stubEnv('DB_PATH', resolve('paint.db'));
	await run(() => import('./db-migrate'), '--db', 'ignored.db', '--namespace', 'paint', '--migrations', schema);
	expect(existsSync('ignored.db')).toBe(false);
	await run(() => import('./seed-db'));
	await run(() => import('./seed-db'));
	expect(rows('SELECT name FROM paint ORDER BY name')).toEqual(['Mephiston Red', 'Sanguine Scarlet']);
	expect(rows('SELECT label FROM paint_brand ORDER BY label')).toEqual(['Citadel', 'Two Thin Coats']);
});

it('preserves local data on initialization and replaces it on explicit import', async () => {
	const { put, run } = workspace();
	vi.stubEnv('DB_PATH', undefined);
	const args = ['--db', 'paint.db', '--data', 'data'];
	const init = [...args, '--initialize', '--migrations', schema];
	put('data/paint_brand.json', '[{"id":"brand","label":"Original"}]');
	await run(() => import('./db-import'), ...init);
	put('data/paint_brand.json', '[{"id":"brand","label":"Updated"}]');
	await run(() => import('./db-import'), ...init);
	expect(rows('SELECT label FROM paint_brand')).toEqual(['Original']);
	await run(() => import('./db-import'), ...args);
	expect(rows('SELECT label FROM paint_brand')).toEqual(['Updated']);
});

it('rejects missing arguments before opening a database', async () => {
	const { run } = workspace();
	vi.stubEnv('DB_PATH', undefined);
	await expect(run(() => import('./db-import'), '--db', 'paint.db')).rejects.toThrow('Missing argument: --data');
	await expect(run(() => import('./db-migrate'), '--db', 'paint.db', '--migrations', schema)).rejects.toThrow(
		'Missing argument: --namespace'
	);
	expect(existsSync('paint.db')).toBe(false);
});
