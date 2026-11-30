/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ButtonColorDefinition, ButtonComponent, InputComponent } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { finalize } from 'rxjs';

import { DashboardContainerComponent } from '../dashboard-container/dashboard-container.component';
import { i18nTextModules } from '../i18n/i18n';

/** Lets an authorized operator configure the Twitch app and user grant. */
@Component({
	selector: 'stream-dashboard-config',
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [ReactiveFormsModule, DashboardContainerComponent, InputComponent, ButtonComponent],
	templateUrl: './config.component.html',
	styleUrl: './config.component.scss'
})
export class ConfigComponent {
	protected readonly configurationLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.Configuration);
	protected readonly configKeyHelpLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.ConfigKeyHelp);
	protected readonly configKeyLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.ConfigKey);
	protected readonly twitchAppLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.TwitchApp);
	protected readonly saveTwitchAppLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.SaveTwitchApp);
	protected readonly twitchAccountLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.TwitchAccount);
	protected readonly redirectHelpLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.RedirectHelp);
	protected readonly permissionsLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.Permissions);
	protected readonly readChatLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.ReadChat);
	protected readonly sendChatLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.SendChat);
	protected readonly alertsLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.Alerts);
	protected readonly reconnectPermissionsLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.ReconnectPermissions);
	protected readonly connectLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.Connect);
	protected readonly enterTokenLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.EnterToken);
	protected readonly refreshTokenLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.RefreshToken);
	protected readonly saveTokenLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.SaveToken);

	protected readonly texts = i18nTextModules['stream-overlay-dashboard'];

	private readonly http = inject(HttpClient);
	private readonly document = inject(DOCUMENT);
	private readonly destroyRef = inject(DestroyRef);
	protected readonly ButtonColorDefinition = ButtonColorDefinition;
	protected readonly saving = signal(false);
	protected readonly needsConfigKey = signal(false);
	protected readonly redirectUri = signal('');
	protected readonly message = signal(this.authorizationResult(inject(ActivatedRoute).snapshot.queryParamMap.get('twitch') ?? ''));
	protected readonly messageLabel = translateSignal(this.message);
	protected readonly configKey = new FormControl('', { nonNullable: true });
	protected readonly appForm = new FormGroup({
		clientId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
		clientSecret: new FormControl('', { nonNullable: true, validators: [Validators.required] })
	});
	protected readonly grantForm = new FormGroup({
		refreshToken: new FormControl('', { nonNullable: true, validators: [Validators.required] })
	});
	protected readonly permissions = new FormGroup({
		chatRead: new FormControl(true, { nonNullable: true }),
		chatWrite: new FormControl(false, { nonNullable: true }),
		alerts: new FormControl(false, { nonNullable: true })
	});

	constructor() {
		afterNextRender(() => {
			const location = this.document.location;
			if (location.protocol === 'http:' && location.hostname === '127.0.0.1') {
				const dashboard = new URL(location.href);
				dashboard.hostname = 'localhost';
				location.replace(dashboard.href);
				return;
			}
			this.http
				.get<{ redirectUri: string }>('/api/twitch/config/redirect-uri')
				.pipe(takeUntilDestroyed(this.destroyRef))
				.subscribe({
					next: ({ redirectUri }) => this.redirectUri.set(redirectUri),
					error: () => this.redirectUri.set('')
				});
		});
	}

	/** Starts the Twitch consent flow with the selected permissions. */
	protected connect(): void {
		if (this.saving()) {
			return;
		}
		const permissions = this.permissions.getRawValue();
		if (!permissions.chatRead && !permissions.chatWrite && !permissions.alerts) {
			this.message.set(this.texts.Config.ChoosePermission);
			return;
		}

		this.saving.set(true);
		this.permissions.disable();
		this.message.set(this.texts.Config.OpeningTwitch);
		this.http
			.post<{ url: string }>('/api/twitch/config/authorize', permissions, { headers: this.authorizationHeaders() })
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => {
					this.permissions.enable();
					this.saving.set(false);
				})
			)
			.subscribe({
				next: ({ url }) => this.document.location.assign(url),
				error: (error: HttpErrorResponse) => {
					this.message.set(error.status === 400 ? this.texts.Config.RedirectMismatch : this.errorMessage(error.status, false));
				}
			});
	}

	/** Stores the app credentials for the next server start. */
	protected saveApp(): void {
		const { clientId, clientSecret } = this.appForm.getRawValue();
		if (clientId.trim() && clientSecret.trim()) {
			this.save('app', { clientId: clientId.trim(), clientSecret: clientSecret.trim() });
		}
	}

	/** Sends the new refresh token to the stream overlay server. */
	protected saveGrant(): void {
		const { refreshToken } = this.grantForm.getRawValue();
		if (refreshToken.trim()) {
			this.save('grant', { refreshToken: refreshToken.trim() });
		}
	}

	private save(kind: 'app' | 'grant', credentials: Record<string, string>): void {
		if (this.saving()) {
			return;
		}

		const isApp = kind === 'app';
		const form = isApp ? this.appForm : this.grantForm;
		this.saving.set(true);
		this.message.set(isApp ? this.texts.Config.SavingApp : this.texts.Config.CheckingGrant);
		form.disable();
		this.http
			.put<void>(isApp ? '/api/twitch/config/app' : '/api/twitch/config', credentials, {
				headers: this.authorizationHeaders()
			})
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => {
					form.enable();
					this.saving.set(false);
				})
			)
			.subscribe({
				next: () => {
					form.reset();
					this.message.set(isApp ? this.texts.Config.AppSaved : this.texts.Config.GrantSaved);
				},
				error: (error: HttpErrorResponse) => this.message.set(this.errorMessage(error.status, isApp))
			});
	}

	private authorizationHeaders(): Record<string, string> {
		const key = this.configKey.getRawValue().trim();
		return key ? { Authorization: `Bearer ${key}` } : {};
	}

	private errorMessage(status: number, isApp: boolean): string {
		switch (status) {
			case 400:
				return isApp ? this.texts.Config.MissingAppCredentials : this.texts.Config.RejectedToken;
			case 401:
				this.needsConfigKey.set(true);
				return this.configKey.getRawValue().trim() ? this.texts.Config.InvalidKey : this.texts.Config.MissingKey;
			case 503:
				return this.texts.Config.AppRequired;
			default:
				return isApp ? this.texts.Config.AppSaveFailed : this.texts.Config.GrantSaveFailed;
		}
	}

	private authorizationResult(result: string): string {
		switch (result) {
			case 'connected':
				return this.texts.Config.Connected;
			case 'denied':
				return this.texts.Config.Denied;
			case 'expired':
				return this.texts.Config.Expired;
			case 'failed':
				return this.texts.Config.Failed;
			default:
				return '';
		}
	}
}
