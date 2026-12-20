/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

/** Validates and normalizes NFC tag identifiers. */
export class NfcUid {
	/**
	 * Normalizes an ISO/IEC 14443 Type A tag UID.
	 *
	 * @param uid The raw UID.
	 * @returns The uppercase hexadecimal UID without separators.
	 * @throws TypeError When the UID is invalid.
	 */
	public static normalize(uid: string): string {
		const normalized = uid
			.trim()
			.replace(/[\s:-]/g, '')
			.toUpperCase();

		if (!/^(?:[0-9A-F]{8}|[0-9A-F]{14}|[0-9A-F]{20})$/.test(normalized)) {
			throw new TypeError('Invalid NFC tag UID.');
		}

		return normalized;
	}
}
