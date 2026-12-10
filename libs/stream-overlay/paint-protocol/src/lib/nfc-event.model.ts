/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export const NfcEvent = {
	GetStatus: 'nfc.status.get',
	StatusChanged: 'nfc.status.changed',
	TagDetected: 'nfc.tag.detected',
	TagsChanged: 'nfc.tags.changed'
} as const;
