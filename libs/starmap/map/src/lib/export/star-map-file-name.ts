/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

/**
 * Creates normalized file names for star map exports.
 */
export class StarMapFileName {
	/**
	 * Creates a file name using the normalized map name and file extension.
	 *
	 * @param name The name of the star map.
	 * @param extension The file extension of the export.
	 * @returns The normalized file name including its extension.
	 */
	public static create(name: string, extension: 'json' | 'svg'): string {
		const normalized = name
			.trim()
			.toLowerCase()
			.replace(/\s+/g, '-')
			.replace(/[^a-z0-9_-]/g, '');

		return `${normalized || 'starmap'}.${extension}`;
	}
}
