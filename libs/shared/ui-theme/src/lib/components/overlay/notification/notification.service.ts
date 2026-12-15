/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import {
	createEnvironmentInjector,
	effect,
	EnvironmentInjector,
	ErrorHandler,
	inject,
	Injectable,
	OnDestroy,
	type Signal,
	signal,
	untracked,
	type WritableSignal
} from '@angular/core';
import { translateSignal } from '@jsverse/transloco';

import type {
	NotificationContent,
	NotificationData,
	NotificationOptions,
	NotificationText,
	NotificationTone,
	NotificationTranslation
} from './notification.model';

/** Tracks the countdown until automatic dismissal. */
interface NotificationTimer {
	timeout: ReturnType<typeof setTimeout> | null;
	remainingMs: number;
	startedAt: number;
	paused: boolean;
}

/** Tracks a reactive translation and its last valid value. */
interface NotificationTranslationState {
	readonly key: string;
	readonly source: Signal<string>;
	readonly value: WritableSignal<string>;
}

/** Internal state and resources of a notification. */
interface NotificationEntry {
	readonly data: NotificationData;
	readonly translations: NotificationTranslationState[];
	readonly injector?: EnvironmentInjector;

	active: boolean;

	timer?: NotificationTimer;

	translationTimeout?: ReturnType<typeof setTimeout>;

	cleanup?: () => void;
}

/**
 * Manages static and translated notifications,
 * reactive content, dismissal timers and resources.
 */
@Injectable({
	providedIn: 'root'
})
export class NotificationService implements OnDestroy {
	private static readonly TRANSLATION_TIMEOUT_MS = 30_000;

	private readonly environmentInjector = inject(EnvironmentInjector);

	private readonly errorHandler = inject(ErrorHandler);

	/** Active notifications in display order. */
	private readonly state = signal<NotificationData[]>([]);

	/** All pending and active notifications. */
	private readonly entries = new Map<string, NotificationEntry>();

	private nextId = 0;

	/** Read-only signal of visible notifications. */
	public readonly notifications = this.state.asReadonly();

	/**
	 * Shows a success notification for four seconds by default.
	 *
	 * @param message - Notification content.
	 * @param options - Notification options.
	 * @returns The notification ID.
	 */
	public success(message: NotificationContent, options?: NotificationOptions): string {
		return this.show('success', message, options);
	}

	/**
	 * Shows an informational notification for four seconds by default.
	 *
	 * @param message - Notification content.
	 * @param options - Notification options.
	 * @returns The notification ID.
	 */
	public info(message: NotificationContent, options?: NotificationOptions): string {
		return this.show('info', message, options);
	}

	/**
	 * Shows a warning notification for eight seconds by default.
	 *
	 * @param message - Notification content.
	 * @param options - Notification options.
	 * @returns The notification ID.
	 */
	public warning(message: NotificationContent, options?: NotificationOptions): string {
		return this.show('warning', message, options);
	}

	/**
	 * Shows an error notification that remains visible by default.
	 *
	 * @param message - Notification content.
	 * @param options - Notification options.
	 * @returns The notification ID.
	 */
	public error(message: NotificationContent, options?: NotificationOptions): string {
		return this.show('error', message, options);
	}

	/**
	 * Creates a notification and returns its ID.
	 *
	 * Translated notifications become visible once their initial
	 * translations are available.
	 *
	 * @param tone - Notification severity.
	 * @param message - Notification content.
	 * @param options - Title, position and duration overrides.
	 * @param cleanup - Optional resource cleanup callback.
	 * @returns The notification ID.
	 * @throws RangeError if the duration is invalid.
	 */
	public show(tone: NotificationTone, message: NotificationContent, options: NotificationOptions = {}, cleanup?: () => void): string {
		return untracked(() => {
			const durationMs = this.resolveDuration(tone, options.durationMs);

			const id = `notification-${++this.nextId}`;

			const requiresTranslation = this.isTranslation(message) || this.isTranslation(options.title);

			const injector = requiresTranslation ? createEnvironmentInjector([], this.environmentInjector) : undefined;

			const translations: NotificationTranslationState[] = [];

			try {
				const data: NotificationData = {
					id,
					tone,
					message: this.resolveContent(message, translations, injector),
					title: options.title !== undefined ? this.resolveContent(options.title, translations, injector) : undefined,
					durationMs,
					position: options.position ?? 'top-right'
				};

				const entry: NotificationEntry = {
					data,
					translations,
					injector,
					active: false
				};

				this.entries.set(id, entry);

				if (injector) {
					this.initializeTranslations(entry, injector);
				} else {
					this.activate(entry);
				}

				// Transfer ownership only after successful creation.
				entry.cleanup = cleanup;

				return id;
			} catch (error) {
				if (this.entries.has(id)) {
					this.dismiss(id);
				} else if (injector && !injector.destroyed) {
					injector.destroy();
				}

				throw error;
			}
		});
	}

	/**
	 * Removes a pending or active notification and releases
	 * its associated resources.
	 *
	 * @param id - Notification ID.
	 */
	public dismiss(id: string): void {
		const entry = this.entries.get(id);

		if (!entry) {
			return;
		}

		// Remove the entry before invoking cleanup callbacks.
		this.entries.delete(id);

		this.clearTimer(entry);
		this.clearTranslationTimeout(entry);

		if (entry.active) {
			this.state.update((notifications) => notifications.filter((notification) => notification.id !== id));
		}

		this.cleanupEntry(entry);
	}

	/** Removes all pending and active notifications. */
	public clear(): void {
		for (const id of this.entries.keys()) {
			this.dismiss(id);
		}
	}

	/**
	 * Pauses the dismissal timer of an active notification.
	 *
	 * @param id - Notification ID.
	 */
	public pause(id: string): void {
		const timer = this.entries.get(id)?.timer;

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
	 * Resumes a paused dismissal timer.
	 *
	 * @param id - Notification ID.
	 */
	public resume(id: string): void {
		const timer = this.entries.get(id)?.timer;

		if (!timer?.paused) {
			return;
		}

		timer.paused = false;

		this.scheduleTimer(id, timer);
	}

	/** Releases all notifications and their resources. */
	public ngOnDestroy(): void {
		this.clear();
	}

	/**
	 * Initializes a notification's reactive translations.
	 *
	 * @param entry - Notification entry.
	 * @param injector - Notification-owned injection context.
	 */
	private initializeTranslations(entry: NotificationEntry, injector: EnvironmentInjector): void {
		const id = entry.data.id;

		// Cached translations may already be available.
		this.synchronizeTranslations(entry);

		if (!entry.active) {
			entry.translationTimeout = setTimeout(() => {
				if (!this.entries.has(id) || entry.active) {
					return;
				}

				const keys = entry.translations
					.filter(({ source, key }) => !this.isResolvedTranslation(source(), key))
					.map(({ key }) => key)
					.join(', ');

				this.dismiss(id);

				this.errorHandler.handleError(new Error(`Notification translation timed out (${id}): ${keys}`));
			}, NotificationService.TRANSLATION_TIMEOUT_MS);
		}

		// Keep translations synchronized for the notification's lifetime.
		effect(
			() => {
				try {
					this.synchronizeTranslations(entry);
				} catch (error) {
					untracked(() => {
						this.dismiss(id);
						this.errorHandler.handleError(error);
					});
				}
			},
			{ injector }
		);
	}

	/**
	 * Resolves notification content into static or reactive text.
	 *
	 * @param content - Notification content.
	 * @param translations - Translation state registry.
	 * @param injector - Notification-owned injection context.
	 * @returns Content suitable for rendering.
	 */
	private resolveContent(
		content: NotificationContent,
		translations: NotificationTranslationState[],
		injector?: EnvironmentInjector
	): NotificationText {
		if (!this.isTranslation(content)) {
			return content;
		}

		if (!injector) {
			throw new Error('Translated notifications require an injector.');
		}

		const source = translateSignal(content.key, content.params, content.scope ? { scope: content.scope } : undefined, injector);

		const value = signal('');

		translations.push({
			key: content.key,
			source,
			value
		});

		return value.asReadonly();
	}

	/**
	 * Synchronizes valid translations and activates pending
	 * notifications.
	 *
	 * @param entry - Notification entry.
	 */
	private synchronizeTranslations(entry: NotificationEntry): void {
		if (!this.entries.has(entry.data.id)) {
			return;
		}

		const values = entry.translations.map((translation) => ({
			translation,
			text: translation.source()
		}));

		const ready = values.every(({ translation, text }) => this.isResolvedTranslation(text, translation.key));

		if (!ready) {
			return;
		}

		untracked(() => {
			for (const { translation, text } of values) {
				translation.value.set(text);
			}

			this.activate(entry);
		});
	}

	/**
	 * Publishes a notification and starts its dismissal timer.
	 *
	 * Already active or dismissed entries are ignored.
	 *
	 * @param entry - Notification entry.
	 */
	private activate(entry: NotificationEntry): void {
		if (entry.active || !this.entries.has(entry.data.id)) {
			return;
		}

		entry.active = true;

		this.clearTranslationTimeout(entry);

		this.state.update((notifications) => [...notifications, entry.data]);

		if (entry.data.durationMs !== null) {
			this.startTimer(entry, entry.data.durationMs);
		}
	}

	/**
	 * Determines whether content describes a translation.
	 *
	 * @param content - Optional notification content.
	 * @returns Whether content is a translation descriptor.
	 */
	private isTranslation(content: NotificationContent | undefined): content is NotificationTranslation {
		return typeof content === 'object' && 'key' in content;
	}

	/**
	 * Checks whether a translation contains displayable text.
	 *
	 * @param value - Current translation value.
	 * @param key - Requested translation key.
	 * @returns Whether the translation is resolved.
	 */
	private isResolvedTranslation(value: string | undefined, key: string): value is string {
		return typeof value === 'string' && value.trim().length > 0 && value !== key && !value.endsWith(`.${key}`);
	}

	/**
	 * Validates the duration or selects the tone's default.
	 *
	 * @param tone - Notification severity.
	 * @param durationMs - Optional duration override.
	 * @returns Duration or null for persistent notifications.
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
	 * @param entry - Notification entry.
	 * @param durationMs - Initial duration.
	 */
	private startTimer(entry: NotificationEntry, durationMs: number): void {
		const timer: NotificationTimer = {
			timeout: null,
			remainingMs: durationMs,
			startedAt: Date.now(),
			paused: false
		};

		entry.timer = timer;

		this.scheduleTimer(entry.data.id, timer);
	}

	/**
	 * Schedules dismissal after the remaining duration.
	 *
	 * @param id - Notification ID.
	 * @param timer - Notification timer.
	 */
	private scheduleTimer(id: string, timer: NotificationTimer): void {
		timer.startedAt = Date.now();

		timer.timeout = setTimeout(() => {
			this.dismiss(id);
		}, timer.remainingMs);
	}

	/**
	 * Cancels a notification's dismissal timer.
	 *
	 * @param entry - Notification entry.
	 */
	private clearTimer(entry: NotificationEntry): void {
		const timer = entry.timer;

		if (timer && timer.timeout !== null) {
			clearTimeout(timer.timeout);
		}

		entry.timer = undefined;
	}

	/**
	 * Cancels the initial translation timeout.
	 *
	 * @param entry - Notification entry.
	 */
	private clearTranslationTimeout(entry: NotificationEntry): void {
		if (entry.translationTimeout !== undefined) {
			clearTimeout(entry.translationTimeout);

			entry.translationTimeout = undefined;
		}
	}

	/**
	 * Releases resources owned by a notification.
	 *
	 * @param entry - Notification entry.
	 */
	private cleanupEntry(entry: NotificationEntry): void {
		try {
			if (entry.injector && !entry.injector.destroyed) {
				entry.injector.destroy();
			}
		} catch (error) {
			this.errorHandler.handleError(error);
		} finally {
			try {
				entry.cleanup?.();
			} catch (error) {
				this.errorHandler.handleError(error);
			}
		}
	}
}
