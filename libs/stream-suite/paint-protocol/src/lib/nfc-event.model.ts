/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export const NfcEvent = {
	GetStatus: 'nfc.status.get',
	StatusChanged: 'nfc.status.changed',
	TagDetected: 'nfc.tag.detected',
	TagsChanged: 'nfc.tags.changed',

	LearningStart: 'nfc.learning.start',
	LearningStop: 'nfc.learning.stop',
	LearningGet: 'nfc.learning.get',
	LearningChanged: 'nfc.learning.changed',
	LearningError: 'nfc.learning.error',
	LearningTagDetected: 'nfc.learning.tag.detected'
} as const;
