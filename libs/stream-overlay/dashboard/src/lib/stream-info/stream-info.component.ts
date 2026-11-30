/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ButtonColorDefinition, ButtonComponent, InputComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { StreamStateService } from '@application-platform/stream-overlay-data-access';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { finalize } from 'rxjs';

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
	protected readonly headingLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.Heading);
	protected readonly titleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.Title);
	protected readonly exampleTitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.ExampleTitle);
	protected readonly loadTwitchTitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.LoadTwitchTitle);
	protected readonly subtitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].StreamInfo.Subtitle);

	protected readonly texts = i18nTextModules['stream-overlay-dashboard'];

	private readonly http = inject(HttpClient);
	private readonly destroyRef = inject(DestroyRef);
	private readonly streamStateService = inject(StreamStateService);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;
	protected readonly loadingTitle = signal(false);
	protected readonly titleStatus = signal('');
	protected readonly titleStatusLabel = translateSignal(this.titleStatus);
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
		this.titleStatus.set(this.texts.StreamInfo.LoadingTitle);
		this.http
			.get<{ title: string }>('/api/twitch/stream-title')
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => this.loadingTitle.set(false))
			)
			.subscribe({
				next: (result) => {
					if (title.value !== previousTitle) {
						this.titleStatus.set(this.texts.StreamInfo.TitleEdited);
						return;
					}
					title.setValue(result.title);
					this.titleStatus.set(this.texts.StreamInfo.TitleLoaded);
				},
				error: (error: HttpErrorResponse) => this.titleStatus.set(this.titleError(error.status))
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

	private titleError(status: number): string {
		switch (status) {
			case 404:
				return this.texts.StreamInfo.NoTitle;
			case 429:
				return this.texts.StreamInfo.RateLimited;
			case 503:
				return this.texts.StreamInfo.Unavailable;
			default:
				return this.texts.StreamInfo.TitleLoadFailed;
		}
	}
}
