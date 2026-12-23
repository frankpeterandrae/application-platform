/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import path from 'node:path';

import { SqliteDatabase } from '@application-platform/shared-data-db';
import { PaintDatabase } from '@application-platform/stream-suite-paint-data-access';

const args = process.argv.slice(2);

const dbPath = path.resolve(process.env['DB_PATH'] ?? getArg('--db'));

const dataDir = path.resolve(getArg('--data'));

const db = SqliteDatabase.open(dbPath);
/**
 * Returns the value belonging to a command-line argument.
 *
 * @param name Argument name.
 * @returns Argument value.
 */
function getArg(name: string): string {
	const index = args.indexOf(name);

	if (index === -1 || !args[index + 1]) {
		throw new Error(`Missing argument: ${name}`);
	}

	return args[index + 1];
}

try {
	const database = new PaintDatabase(db, dataDir);

	if (args.includes('--initialize')) {
		database.prepare(path.resolve(getArg('--migrations')));
		console.log(`Datenbank bereit: ${dbPath}`);
	} else {
		database.importSnapshot();
		console.log(`Datenbankimport erfolgreich: ${dbPath}`);
	}
} finally {
	db.close();
}
