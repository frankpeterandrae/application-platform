/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export type NotificationTone = 'info' | 'success' | 'warning' | 'error';

export type NotificationPosition = 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface NotificationOptions {
	title?: string;
	durationMs?: number | null;
	position?: NotificationPosition;
}

export interface NotificationData {
	readonly id: string;
	readonly title?: string;
	readonly message: string;
	readonly tone: NotificationTone;
	readonly durationMs: number | null;
	readonly position: NotificationPosition;
}
