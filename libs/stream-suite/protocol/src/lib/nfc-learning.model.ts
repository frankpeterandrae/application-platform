/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { PaintId } from '@application-platform/shared-paint';

/**
 * Requests activation of the learning mode or a change
 * of its target paint.
 */
export interface NfcLearningRequest {
	readonly paintId: PaintId;
}

/**
 * Represents the current NFC learning mode from
 * the perspective of a WebSocket client.
 */
export type NfcLearningState =
	| {
			readonly active: false;
	  }
	| {
			readonly active: true;
			readonly owned: boolean;
			readonly paintId: PaintId;
			readonly revision: number;
	  };

/**
 * Represents a tag detected during NFC learning.
 */
export interface NfcLearningTagDetection {
	readonly uid: string;
	readonly paintId: PaintId;
	readonly revision: number;
}

/**
 * Identifies rejected NFC learning operations.
 */
export enum NfcLearningErrorCode {
	BUSY = 'busy',
	INVALID_PAINT_ID = 'invalid-paint-id',
	PAINT_NOT_FOUND = 'paint-not-found',
	NOT_OWNER = 'not-owner',
	INTERNAL_ERROR = 'internal-error'
}

/**
 * Describes a rejected learning operation.
 */
export interface NfcLearningError {
	readonly code: NfcLearningErrorCode;
}
