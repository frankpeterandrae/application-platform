/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint, PaintBrandDefinition } from '@application-platform/shared-paint';

/**
 * Provides the data required by the paint editor dialog.
 */
export interface PaintEditorDialogData {
	readonly paint?: Paint;
	readonly brands: readonly PaintBrandDefinition[];
	readonly paints: readonly Paint[];
	readonly onChanged: () => void;
}
