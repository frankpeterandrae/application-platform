/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type Db, importDatabaseSnapshot, migrate } from '@application-platform/data-db';

import { paintSnapshotConfig } from './paint-snapshot.config';

/** Apply migrations on every start and seed only a new paint schema. */
export function preparePaintDatabase(db: Db, migrationsDir: string, dataDir: string): void {
	if (hasPaintSchema(db)) {
		migrate(db, migrationsDir, 'paint');
		return;
	}

	runImport(db, dataDir, migrationsDir);
}

/** Replace snapshot-backed tables and reset recent selections atomically. */
export function importPaintSnapshot(db: Db, dataDir: string): void {
	runImport(db, dataDir);
}

/** An empty paint table still represents an initialized database. */
function hasPaintSchema(db: Db): boolean {
	return !!db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'paint'").get();
}

/** Include initial migrations and recent selections in the snapshot rollback. */
function runImport(db: Db, dataDir: string, migrationsDir?: string): void {
	// SQLite ignores foreign_keys changes inside transactions. The snapshot
	// importer checks all foreign keys before the outer transaction commits.
	db.pragma('foreign_keys = OFF');
	try {
		const replace = db.transaction(() => {
			if (migrationsDir !== undefined) {
				// Another startup may have initialized the schema while we waited for the lock.
				const initialized = hasPaintSchema(db);
				migrate(db, migrationsDir, 'paint');
				if (initialized) {
					return;
				}
			}

			db.prepare('DELETE FROM paint_recent_selection').run();
			importDatabaseSnapshot(db, dataDir, paintSnapshotConfig);
		});
		replace.immediate();
	} finally {
		db.pragma('foreign_keys = ON');
	}
}
