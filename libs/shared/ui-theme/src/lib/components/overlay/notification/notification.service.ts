/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Injectable, OnDestroy, signal } from '@angular/core';

import type { NotificationData, NotificationOptions, NotificationTone } from './notification.model';

/** Tracks the countdown until automatic dismissal. */
interface NotificationTimer {
	/** Pending timeout handle, or `null` while paused. */
	timeout: ReturnType<typeof setTimeout> | null;
	/** Milliseconds left at the last start, resume or pause. */
	remainingMs: number;
	/** Unix timestamp in milliseconds when the countdown last started or resumed. */
	startedAt: number;
	/** Whether the countdown is suspended. */
	paused: boolean;
}

/** Manages active notifications and their automatic dismissal timers. */
@Injectable({
	providedIn: 'root'
})
export class NotificationService implements OnDestroy {
	/** Active notifications in creation order. */
	private readonly state = signal<NotificationData[]>([]);
	/** Running and paused timers keyed by notification ID. */
	private readonly timers = new Map<string, NotificationTimer>();

	/** Counter used to generate unique IDs within this service instance. */
	private nextId = 0;

	/** Read-only signal of active notifications, oldest first. */
	public readonly notifications = this.state.asReadonly();

	/**
	 * Shows a success notification for four seconds by default.
	 *
	 * @param message - Text to display.
	 * @param options - Optional title, position and duration overrides.
	 * @returns The notification ID for dismissal or timer control.
	 * @throws RangeError if the duration is negative or non-finite.
	 */
	public success(message: string, options?: NotificationOptions): string {
		return this.show('success', message, options);
	}

	/**
	 * Shows an informational notification for four seconds by default.
	 *
	 * @param message - Text to display.
	 * @param options - Optional title, position and duration overrides.
	 * @returns The notification ID for dismissal or timer control.
	 * @throws RangeError if the duration is negative or non-finite.
	 */
	public info(message: string, options?: NotificationOptions): string {
		return this.show('info', message, options);
	}

	/**
	 * Shows a warning for eight seconds by default.
	 *
	 * @param message - Text to display.
	 * @param options - Optional title, position and duration overrides.
	 * @returns The notification ID for dismissal or timer control.
	 * @throws RangeError if the duration is negative or non-finite.
	 */
	public warning(message: string, options?: NotificationOptions): string {
		return this.show('warning', message, options);
	}

	/**
	 * Shows an error that stays visible until dismissed by default.
	 *
	 * @param message - Text to display.
	 * @param options - Optional title, position and duration overrides.
	 * @returns The notification ID for dismissal or timer control.
	 * @throws RangeError if the duration is negative or non-finite.
	 */
	public error(message: string, options?: NotificationOptions): string {
		return this.show('error', message, options);
	}

	/**
	 * Adds a notification and starts its countdown unless automatic dismissal is disabled.
	 * The default position is `top-right`. Set `durationMs` to `null` to disable the countdown
	 * or to `0` to schedule immediate dismissal.
	 *
	 * @param tone - Determines appearance and default duration.
	 * @param message - Text to display.
	 * @param options - Optional title, position and duration overrides.
	 * @returns The notification ID for dismissal or timer control.
	 * @throws RangeError if the duration is negative or non-finite.
	 */
	public show(tone: NotificationTone, message: string, options: NotificationOptions = {}): string {
		const id = `notification-${++this.nextId}`;

		const durationMs = this.resolveDuration(tone, options.durationMs);

		const notification: NotificationData = {
			id,
			tone,
			message,
			title: options.title,
			durationMs,
			position: options.position ?? 'top-right'
		};

		this.state.update((notifications) => [...notifications, notification]);

		if (durationMs !== null) {
			this.startTimer(id, durationMs);
		}

		return id;
	}

	/**
	 * Removes a notification and cancels its timer, if any.
	 *
	 * @param id - Notification ID.
	 */
	public dismiss(id: string): void {
		this.clearTimer(id);

		this.state.update((notifications) => notifications.filter((notification) => notification.id !== id));
	}

	/** Dismisses all notifications and clears running and paused timers. */
	public clear(): void {
		for (const id of this.timers.keys()) {
			this.clearTimer(id);
		}

		this.state.set([]);
	}

	/**
	 * Pauses a running countdown and saves the remaining time.
	 *
	 * @param id - Notification ID.
	 */
	public pause(id: string): void {
		const timer = this.timers.get(id);

		if (!timer || timer.paused) {
			return;
		}

		if (timer.timeout !== null) {
			clearTimeout(timer.timeout);
			timer.timeout = null;
		}

		const elapsed = Date.now() - timer.startedAt;

		timer.remainingMs = Math.max(0, timer.remainingMs - elapsed);

		timer.paused = true;
	}

	/**
	 * Resumes a paused countdown using the remaining time.
	 *
	 * @param id - Notification ID.
	 */
	public resume(id: string): void {
		const timer = this.timers.get(id);

		if (!timer?.paused) {
			return;
		}

		timer.paused = false;

		this.scheduleTimer(id, timer);
	}

	/** Clears notifications and timers when Angular destroys the service. */
	public ngOnDestroy(): void {
		this.clear();
	}

	/**
	 * Validates the duration or selects the default for the notification tone.
	 *
	 * @param tone - Tone used when the duration is omitted.
	 * @param durationMs - Duration in milliseconds or `null` to disable automatic dismissal.
	 * @returns The countdown duration in milliseconds or `null` for a persistent notification.
	 * @throws RangeError if the duration is negative or non-finite.
	 */
	private resolveDuration(tone: NotificationTone, durationMs?: number | null): number | null {
		if (durationMs === null) {
			return null;
		}

		if (durationMs !== undefined) {
			if (!Number.isFinite(durationMs) || durationMs < 0) {
				throw new RangeError('Notification duration must be a non-negative finite number.');
			}

			return durationMs;
		}

		switch (tone) {
			case 'success':
			case 'info':
				return 4000;

			case 'warning':
				return 8000;

			case 'error':
				return null;
		}
	}

	/**
	 * Creates and starts a dismissal timer.
	 *
	 * @param id - Notification ID.
	 * @param durationMs - Initial countdown duration in milliseconds.
	 */
	private startTimer(id: string, durationMs: number): void {
		const timer: NotificationTimer = {
			timeout: null,
			remainingMs: durationMs,
			startedAt: Date.now(),
			paused: false
		};

		this.timers.set(id, timer);
		this.scheduleTimer(id, timer);
	}

	/**
	 * Schedules dismissal after the remaining time and records when the countdown started.
	 *
	 * @param id - Notification ID.
	 * @param timer - Countdown state to update.
	 */
	private scheduleTimer(id: string, timer: NotificationTimer): void {
		timer.startedAt = Date.now();

		timer.timeout = setTimeout(() => {
			this.dismiss(id);
		}, timer.remainingMs);
	}

	/**
	 * Cancels any pending timeout and removes the timer from the registry.
	 *
	 * @param id - Notification ID.
	 */
	private clearTimer(id: string): void {
		const timer = this.timers.get(id);

		if (!timer) {
			return;
		}

		if (timer.timeout !== null) {
			clearTimeout(timer.timeout);
		}

		this.timers.delete(id);
	}
}
