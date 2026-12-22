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
import { Scopes } from '@application-platform/shared-angular';
import { ButtonColorDefinition, ButtonComponent, InputComponent, NotificationService } from '@application-platform/shared-ui-theme';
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
	protected readonly clientIdLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.ClientId);
	protected readonly clientSecretLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.ClientSecret);
	protected readonly configurationLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.Configuration);
	protected readonly configKeyHelpLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.ConfigKeyHelp);
	protected readonly configKeyLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.ConfigKey);
	protected readonly twitchAppLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.TwitchApp);
	protected readonly saveTwitchAppLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.SaveTwitchApp);
	protected readonly twitchAccountLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.TwitchAccount);
	protected readonly redirectHelpLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.RedirectHelp);
	protected readonly permissionsLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.Permissions);
	protected readonly readChatLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.ReadChat);
	protected readonly sendChatLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.SendChat);
	protected readonly alertsLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.Alerts);
	protected readonly reconnectPermissionsLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].Config.lbl.ReconnectPermissions
	);
	protected readonly connectLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.Connect);
	protected readonly enterTokenLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.EnterToken);
	protected readonly refreshTokenLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.RefreshToken);
	protected readonly saveTokenLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].Config.lbl.SaveToken);

	protected readonly texts = i18nTextModules['stream-overlay-dashboard'];

	private readonly http = inject(HttpClient);
	private readonly document = inject(DOCUMENT);
	private readonly destroyRef = inject(DestroyRef);
	private readonly route = inject(ActivatedRoute);
	private readonly notificationService = inject(NotificationService);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;
	protected readonly saving = signal(false);
	protected readonly needsConfigKey = signal(false);
	protected readonly redirectUri = signal('');
	protected readonly message = signal('');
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

			this.showAuthorizationResult(this.route.snapshot.queryParamMap.get('twitch') ?? '');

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
			this.message.set(this.texts.Config.msg.ChoosePermission);
			return;
		}

		this.saving.set(true);
		this.permissions.disable();
		this.message.set(this.texts.Config.msg.OpeningTwitch);

		this.http
			.post<{ url: string }>('/api/twitch/config/authorize', permissions, {
				headers: this.authorizationHeaders()
			})
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => {
					this.permissions.enable();
					this.saving.set(false);

					if (this.message() === this.texts.Config.msg.OpeningTwitch) {
						this.message.set('');
					}
				})
			)
			.subscribe({
				next: ({ url }) => this.document.location.assign(url),
				error: (error: HttpErrorResponse) => {
					if (error.status === 400) {
						this.message.set('');
						this.notificationService.error({
							key: this.texts.Config.msg.RedirectMismatch,
							scope: Scopes.STREAM_DASHBOARD
						});
						return;
					}

					this.handleError(error.status, false);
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
		const pendingMessage = isApp ? this.texts.Config.msg.SavingApp : this.texts.Config.msg.CheckingGrant;

		this.saving.set(true);
		this.message.set(pendingMessage);
		form.disable();

		this.http
			.put<void>(isApp ? '/api/twitch/config/app' : '/api/twitch/config', credentials, { headers: this.authorizationHeaders() })
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => {
					form.enable();
					this.saving.set(false);

					if (this.message() === pendingMessage) {
						this.message.set('');
					}
				})
			)
			.subscribe({
				next: () => {
					form.reset();
					this.message.set('');

					if (isApp) {
						this.notificationService.success(
							{
								key: this.texts.Config.msg.AppSaved,
								scope: Scopes.STREAM_DASHBOARD
							},
							{
								durationMs: null
							}
						);
					} else {
						this.notificationService.success({
							key: this.texts.Config.msg.GrantSaved,
							scope: Scopes.STREAM_DASHBOARD
						});
					}
				},
				error: (error: HttpErrorResponse) => {
					this.handleError(error.status, isApp);
				}
			});
	}

	private authorizationHeaders(): Record<string, string> {
		const key = this.configKey.getRawValue().trim();
		return key ? { Authorization: `Bearer ${key}` } : {};
	}

	private handleError(status: number, isApp: boolean): void {
		this.message.set('');

		switch (status) {
			case 400:
				if (isApp) {
					this.message.set(this.texts.Config.msg.MissingAppCredentials);
				} else {
					this.notificationService.error({
						key: this.texts.Config.msg.RejectedToken,
						scope: Scopes.STREAM_DASHBOARD
					});
				}
				break;

			case 401:
				this.needsConfigKey.set(true);

				this.message.set(this.configKey.getRawValue().trim() ? this.texts.Config.msg.InvalidKey : this.texts.Config.msg.MissingKey);
				break;

			case 503:
				this.notificationService.error({
					key: this.texts.Config.msg.AppRequired,
					scope: Scopes.STREAM_DASHBOARD
				});
				break;

			default:
				this.notificationService.error({
					key: isApp ? this.texts.Config.msg.AppSaveFailed : this.texts.Config.msg.GrantSaveFailed,
					scope: Scopes.STREAM_DASHBOARD
				});
		}
	}

	/**
	 * Displays the result returned by the Twitch OAuth callback.
	 *
	 * @param result - Authorization result from the route query parameters.
	 */
	/**
	 * Displays the result returned by the Twitch OAuth callback.
	 *
	 * @param result - Authorization result from the route query parameters.
	 */
	private showAuthorizationResult(result: string): void {
		switch (result) {
			case 'connected':
				this.notificationService.success({
					key: this.texts.Config.msg.Connected,
					scope: Scopes.STREAM_DASHBOARD
				});
				break;

			case 'denied':
				this.notificationService.warning({
					key: this.texts.Config.msg.Denied,
					scope: Scopes.STREAM_DASHBOARD
				});
				break;

			case 'expired':
				this.notificationService.warning({
					key: this.texts.Config.msg.Expired,
					scope: Scopes.STREAM_DASHBOARD
				});
				break;

			case 'failed':
				this.notificationService.error({
					key: this.texts.Config.msg.Failed,
					scope: Scopes.STREAM_DASHBOARD
				});
				break;
		}
	}
}
