/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { PaintId } from './paint.model';

/**
 * Associates a physical NFC tag with a paint.
 */
export interface PaintNfcTag {
	readonly uid: string;
	readonly paintId: PaintId;
}
