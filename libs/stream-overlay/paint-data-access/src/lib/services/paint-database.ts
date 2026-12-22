/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type Db, DatabaseMigrations, DatabaseSnapshotImport } from '@application-platform/shared-data-db';

import { paintSnapshotConfig } from './paint-snapshot.config';

/** Initializes the paint schema and imports snapshots using an existing connection. */
export class PaintDatabase {
	constructor(
		private readonly db: Db,
		private readonly dataDir: string
	) {}

	/** Apply migrations on every start and seed only a new paint schema. */
	public prepare(migrationsDir: string): void {
		if (this.hasPaintSchema()) {
			DatabaseMigrations.run(this.db, migrationsDir, 'paint');
			return;
		}

		this.runImport(migrationsDir);
	}

	/** Replace snapshot-backed tables and reset recent selections atomically. */
	public importSnapshot(): void {
		this.runImport();
	}

	/** An empty paint table still represents an initialized database. */
	private hasPaintSchema(): boolean {
		return !!this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'paint'").get();
	}

	/** Include initial migrations and recent selections in the snapshot rollback. */
	private runImport(migrationsDir?: string): void {
		// SQLite ignores foreign_keys changes inside transactions. The snapshot
		// importer checks all foreign keys before the outer transaction commits.
		this.db.pragma('foreign_keys = OFF');
		try {
			const replace = this.db.transaction(() => {
				if (migrationsDir !== undefined) {
					// Another startup may have initialized the schema while we waited for the lock.
					const initialized = this.hasPaintSchema();
					DatabaseMigrations.run(this.db, migrationsDir, 'paint');
					if (initialized) {
						return;
					}
				}

				this.db.prepare('DELETE FROM paint_recent_selection').run();
				DatabaseSnapshotImport.run(this.db, this.dataDir, paintSnapshotConfig);
			});
			replace.immediate();
		} finally {
			this.db.pragma('foreign_keys = ON');
		}
	}
}
