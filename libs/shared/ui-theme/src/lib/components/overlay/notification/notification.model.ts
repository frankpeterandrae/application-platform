/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Signal } from '@angular/core';

/** Static or reactive notification text. */
export type NotificationText = string | Signal<string>;

/** Describes a translatable notification text. */
export interface NotificationTranslation {
	readonly key: string;
	readonly scope?: string;
	readonly params?: Record<string, unknown>;
}

/** Content accepted by the notification service. */
export type NotificationContent = NotificationText | NotificationTranslation;

export type NotificationTone = 'info' | 'success' | 'warning' | 'error';

export type NotificationPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface NotificationOptions {
	title?: NotificationContent;
	durationMs?: number | null;
	position?: NotificationPosition;
}

export interface NotificationData {
	readonly id: string;
	readonly title?: NotificationText;
	readonly message: NotificationText;
	readonly tone: NotificationTone;
	readonly durationMs: number | null;
	readonly position: NotificationPosition;
}
