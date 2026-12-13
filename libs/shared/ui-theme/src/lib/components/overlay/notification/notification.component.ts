/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { IconDefinition } from '../../../enums';

import type { NotificationData, NotificationTone } from './notification.model';

const NOTIFICATION_ICONS: Record<NotificationTone, IconDefinition> = {
	info: IconDefinition.INFO,
	success: IconDefinition.CHECK,
	warning: IconDefinition.ATTENTION,
	error: IconDefinition.ERROR
};

/**
 * Displays a single notification managed by the
 * NotificationContainerComponent.
 *
 * The component does not manage its own lifecycle or timers.
 */
@Component({
	selector: 'theme-notification',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[attr.data-tone]': 'notification().tone',
		'(mouseenter)': 'onMouseEnter()',
		'(mouseleave)': 'onMouseLeave()',
		'(focusin)': 'onFocusIn()',
		'(focusout)': 'onFocusOut($event)'
	},
	imports: [FastSvgComponent],
	templateUrl: './notification.component.html',
	styleUrl: './notification.component.scss'
})
export class NotificationComponent {
	/** Notification to display. */
	public readonly notification = input.required<NotificationData>();

	/** Translated accessible label for the close button. */
	public readonly closeLabel = input.required<string>();

	/** Emitted when the notification is manually dismissed. */
	public readonly dismissed = output<string>();

	/** Emitted when the expiration timer should pause. */
	public readonly paused = output<string>();

	/** Emitted when the expiration timer should resume. */
	public readonly resumed = output<string>();

	protected readonly closeIcon = IconDefinition.CLOSE;

	protected readonly icon = computed(() => NOTIFICATION_ICONS[this.notification().tone]);

	protected readonly role = computed(() => (this.notification().tone === 'error' ? 'alert' : 'status'));

	private hovered = false;
	private focused = false;
	private timerPaused = false;

	protected dismiss(): void {
		this.dismissed.emit(this.notification().id);
	}

	protected onMouseEnter(): void {
		this.hovered = true;
		this.updatePauseState();
	}

	protected onMouseLeave(): void {
		this.hovered = false;
		this.updatePauseState();
	}

	protected onFocusIn(): void {
		this.focused = true;
		this.updatePauseState();
	}

	protected onFocusOut(event: FocusEvent): void {
		const host = event.currentTarget;
		const nextTarget = event.relatedTarget;

		if (host instanceof HTMLElement && nextTarget instanceof Node && host.contains(nextTarget)) {
			return;
		}

		this.focused = false;
		this.updatePauseState();
	}

	private updatePauseState(): void {
		const shouldPause = this.hovered || this.focused;

		if (shouldPause === this.timerPaused) {
			return;
		}

		this.timerPaused = shouldPause;

		if (shouldPause) {
			this.paused.emit(this.notification().id);
		} else {
			this.resumed.emit(this.notification().id);
		}
	}
}
