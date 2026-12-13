/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { ChangeDetectionStrategy, Component, computed, inject, OnDestroy } from '@angular/core';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';

import { NotificationComponent } from './notification.component';
import type { NotificationData, NotificationPosition } from './notification.model';
import { NotificationService } from './notification.service';

const NOTIFICATION_POSITIONS: readonly NotificationPosition[] = [
	'top-left',
	'top-center',
	'top-right',
	'bottom-left',
	'bottom-center',
	'bottom-right'
];

/** Groups active notifications by their viewport position. */
interface NotificationGroup {
	readonly position: NotificationPosition;
	readonly notifications: readonly NotificationData[];
}

/**
 * Displays and stacks notifications managed by the
 * NotificationService.
 *
 * Should be mounted once within the application shell.
 */
@Component({
	selector: 'theme-notification-container',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [provideTranslocoScope(Scopes.THEME)],
	imports: [NotificationComponent],
	templateUrl: './notification-container.component.html',
	styleUrl: './notification-container.component.scss'
})
export class NotificationContainerComponent implements OnDestroy {
	protected readonly notificationService = inject(NotificationService);

	protected readonly closeLabel = translateSignal(
		i18nTextModules['shared-ui-theme'].NotificationContainerComponent.lbl.CloseNotification
	);

	/** Active notifications grouped by viewport position. */
	protected readonly groups = computed<NotificationGroup[]>(() => {
		const notifications = this.notificationService.notifications();

		return NOTIFICATION_POSITIONS.map((position) => ({
			position,
			notifications: notifications.filter((notification) => notification.position === position)
		}));
	});

	/**
	 * Clears active notifications when the container
	 * is removed from the application shell.
	 */
	public ngOnDestroy(): void {
		this.notificationService.clear();
	}
}
