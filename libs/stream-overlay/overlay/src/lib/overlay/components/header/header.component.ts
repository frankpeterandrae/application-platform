/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { StreamStateService, WebSocketService } from '@application-platform/stream-overlay-data-access';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';

import { i18nTextModules } from '../../../i18n/i18n';
import { translationScope } from '../../../i18n/translation-scope';

/**
 * The header component for the stream overlay.
 *
 * This component displays the header of the stream overlay, providing a clear
 * and visually appealing header for the overlay interface.
 */
@Component({
	selector: 'stream-overlay-header',
	standalone: true,
	providers: [provideTranslocoScope(translationScope), StreamStateService, WebSocketService],
	imports: [TranslocoPipe],
	templateUrl: './header.component.html',
	styleUrl: './header.component.scss'
})
export class HeaderComponent {
	protected readonly texts = i18nTextModules['stream-overlay'];

	private readonly streamStateService = inject(StreamStateService);

	protected readonly title = this.streamStateService.title;
	protected readonly subtitle = this.streamStateService.subtitle;
}
