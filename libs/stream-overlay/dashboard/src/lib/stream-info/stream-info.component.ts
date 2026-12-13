/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
	ButtonColorDefinition,
	ButtonComponent,
	InputComponent,
	NotificationService,
	type NotificationTone
} from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { StreamStateService } from '@application-platform/stream-overlay-data-access';
import { provideTranslocoScope, translateSignal, TranslocoService } from '@jsverse/transloco';
import { finalize, take } from 'rxjs';

import { DashboardContainerComponent } from '../dashboard-container/dashboard-container.component';
import { i18nTextModules } from '../i18n/i18n';

/**
 * Allows editing transient stream information.
 */
@Component({
	selector: 'stream-dashboard-stream-info',
	standalone: true,
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [ReactiveFormsModule, InputComponent, ButtonComponent, DashboardContainerComponent],
	templateUrl: './stream-info.component.html',
	styleUrl: './stream-info.component.scss'
})
export class StreamInfoComponent {
	protected readonly exampleSubtitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.lbl.ExampleSubtitle);
	protected readonly applyLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.lbl.Apply);
	protected readonly headingLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.lbl.Heading);
	protected readonly titleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.lbl.Title);
	protected readonly exampleTitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.lbl.ExampleTitle);
	protected readonly loadTwitchTitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.lbl.LoadTwitchTitle);
	protected readonly subtitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.lbl.Subtitle);
	private readonly loadingTitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.msg.LoadingTitle);

	private readonly texts = i18nTextModules['stream-overlay-dashboard'];

	private readonly http = inject(HttpClient);
	private readonly destroyRef = inject(DestroyRef);
	private readonly streamStateService = inject(StreamStateService);
	private readonly notificationService = inject(NotificationService);
	private readonly translocoService = inject(TranslocoService);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;

	protected readonly loadingTitle = signal(false);

	protected readonly twitchButtonLabel = computed(() => (this.loadingTitle() ? this.loadingTitleLabel() : this.loadTwitchTitleLabel()));

	protected readonly form = new FormGroup({
		title: new FormControl<string>(''),
		subtitle: new FormControl<string>('')
	});

	constructor() {
		effect(() => {
			this.form.setValue(
				{
					title: this.streamStateService.title() ?? '',
					subtitle: this.streamStateService.subtitle() ?? ''
				},
				{
					emitEvent: false
				}
			);
		});
	}

	/** Reads the connected Twitch channel's title into the editable form. */
	protected loadTwitchTitle(): void {
		if (this.loadingTitle()) {
			return;
		}

		const title = this.form.controls.title;
		const previousTitle = title.value;

		this.loadingTitle.set(true);

		this.http
			.get<{ title: string }>('/api/twitch/stream-title')
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => this.loadingTitle.set(false))
			)
			.subscribe({
				next: (result) => {
					if (title.value !== previousTitle) {
						this.notify('warning', this.texts.StreamInfo.msg.TitleEdited);
						return;
					}

					title.setValue(result.title);

					this.notify('success', this.texts.StreamInfo.msg.TitleLoaded);
				},
				error: (error: HttpErrorResponse) => {
					this.handleTitleError(error.status);
				}
			});
	}

	/**
	 * Applies the current form values to the stream state.
	 */
	protected apply(): void {
		const { title, subtitle } = this.form.getRawValue();

		this.streamStateService.updateState({
			title: title || undefined,
			subtitle: subtitle || undefined
		});
	}

	/**
	 * Displays a notification describing the Twitch title request failure.
	 *
	 * @param status - HTTP response status.
	 */
	private handleTitleError(status: number): void {
		switch (status) {
			case 404:
				this.notify('info', this.texts.StreamInfo.msg.NoTitle);
				break;

			case 429:
				this.notify('warning', this.texts.StreamInfo.msg.RateLimited);
				break;

			case 503:
				this.notify('error', this.texts.StreamInfo.msg.Unavailable);
				break;

			default:
				this.notify('error', this.texts.StreamInfo.msg.TitleLoadFailed);
				break;
		}
	}

	/**
	 * Translates a message and displays it as a notification.
	 *
	 * @param tone - Notification severity.
	 * @param key - Translation key.
	 */
	private notify(tone: NotificationTone, key: string): void {
		this.translocoService
			.selectTranslate<string>(key, {}, { scope: Scopes.STREAM_DASHBOARD })
			.pipe(take(1), takeUntilDestroyed(this.destroyRef))
			.subscribe((message) => {
				this.notificationService.show(tone, message);
			});
	}
}
