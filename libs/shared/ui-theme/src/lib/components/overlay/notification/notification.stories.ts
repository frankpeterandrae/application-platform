/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Scopes } from '@application-platform/shared-angular';
import { TranslocoService } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

import { i18nTextModules } from '../../../i18n/i18n';
import { expectedText, storyText } from '../../../story-text';

import { NotificationContainerComponent } from './notification-container.component';
import type { NotificationOptions, NotificationPosition, NotificationTone } from './notification.model';
import { NotificationService } from './notification.service';

/** Format the technical position for the English control catalog. */
function positionLabel(position: string): string {
	return position.charAt(0).toUpperCase() + position.slice(1).replace('-', ' ');
}
const germanPositions: Record<NotificationPosition, string> = {
	'top-left': 'Oben links',
	'top-center': 'Oben mittig',
	'top-right': 'Oben rechts',
	'bottom-left': 'Unten links',
	'bottom-center': 'Unten mittig',
	'bottom-right': 'Unten rechts'
};
const NOTIFICATION_TONES: readonly NotificationTone[] = ['info', 'success', 'warning', 'error'];

const NOTIFICATION_POSITIONS: readonly NotificationPosition[] = [
	'top-left',
	'top-center',
	'top-right',
	'bottom-left',
	'bottom-center',
	'bottom-right'
];

/**
 * Storybook host demonstrating the public notification API.
 */
@Component({
	selector: 'theme-notification-story-host',
	imports: [NotificationContainerComponent],
	providers: [NotificationService],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			<div class="actions fpa-flex fpa-gap-1">
				<button type="button" (click)="showNotification()">{{ text('Show notification') }}</button>

				<button type="button" (click)="showVariants()">{{ text('Show all variants') }}</button>

				<button type="button" (click)="showPositions()">{{ text('Show all positions') }}</button>

				<button type="button" (click)="showStack()">{{ text('Show stack') }}</button>

				<button type="button" (click)="clearNotifications()">{{ text('Clear notifications') }}</button>
			</div>
		</div>

		@if (reactiveDemo()) {
			<div class="actions fpa-flex fpa-gap-2 fpa-mt-1">
				<button type="button" (click)="showReactiveNotification()">{{ text('Show reactive notification') }}</button>

				<button type="button" (click)="updateReactiveNotification()">{{ text('Update message') }}</button>
			</div>
		}

		@if (translationDemo()) {
			<div class="actions fpa-flex fpa-gap-2 fpa-mt-1">
				<button type="button" (click)="showTranslatedNotification()">{{ text('Show translated notification') }}</button>

				<button type="button" (click)="toggleLanguage()">{{ text('Switch language') }} ({{ currentLanguage() }})</button>
			</div>
		}

		<theme-notification-container />
	`,
	styles: `
		:host {
			display: flex;
			flex-direction: column;
			justify-content: center;
			align-items: center;
			min-height: 32rem;
			padding: 1rem;
		}

		.actions {
			flex-wrap: wrap;
		}
		button {
			padding: 0.5rem 0.75rem;
			border: 1px solid var(--fpa-text);
			border-radius: 0.375rem;
			background: var(--fpa-raised);
			color: var(--fpa-text);
			font: inherit;
			cursor: pointer;
		}

		button:focus-visible {
			outline: 2px solid currentcolor;
			outline-offset: 2px;
		}
	`
})
class NotificationStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('notification');
	private readonly notificationService = inject(NotificationService);
	private readonly translocoService = inject(TranslocoService);

	private readonly reactiveMessage = signal('Initial message');

	protected readonly currentLanguage = toSignal(this.translocoService.langChanges$);

	/** Visual and semantic notification variant. */
	public readonly tone = input<NotificationTone>('info');

	/** Notification message. */
	public readonly message = input('This is a notification.');

	/** Optional notification title. */
	public readonly title = input('');

	/** Position within the viewport. */
	public readonly position = input<NotificationPosition>('top-right');

	/** Custom duration in milliseconds. */
	public readonly durationMs = input(4000);

	/** Whether the default duration of the selected tone is used. */
	public readonly useDefaultDuration = input(true);

	/** Whether the notification remains visible until dismissed. */
	public readonly persistent = input(false);

	public readonly reactiveDemo = input(false);

	public readonly translationDemo = input(false);

	/** Displays a notification using the current story arguments. */
	protected showNotification(): void {
		const options: NotificationOptions = {
			position: this.position()
		};

		if (this.title()) {
			options.title = computed(() => this.text(this.title()));
		}

		if (this.persistent()) {
			options.durationMs = null;
		} else if (!this.useDefaultDuration()) {
			options.durationMs = this.durationMs();
		}

		this.notificationService.show(
			this.tone(),
			computed(() => this.text(this.message())),
			options
		);
	}

	/** Displays all supported notification tones. */
	protected showVariants(): void {
		this.notificationService.clear();

		this.notificationService.info(
			computed(() => this.text('Information is available.')),
			{
				title: computed(() => this.text('Information')),
				durationMs: null
			}
		);

		this.notificationService.success(
			computed(() => this.text('The operation was successful.')),
			{
				title: computed(() => this.text('Success')),
				durationMs: null
			}
		);

		this.notificationService.warning(
			computed(() => this.text('Please check your configuration.')),
			{
				title: computed(() => this.text('Warning')),
				durationMs: null
			}
		);

		this.notificationService.error(
			computed(() => this.text('The operation failed.')),
			{
				title: computed(() => this.text('Error'))
			}
		);
	}

	/** Displays a persistent notification at every supported position. */
	protected showPositions(): void {
		this.notificationService.clear();

		for (const position of NOTIFICATION_POSITIONS) {
			this.notificationService.info(
				computed(() => this.text(positionLabel(position))),
				{
					position,
					durationMs: null
				}
			);
		}
	}

	/** Displays multiple notifications at the selected position. */
	protected showStack(): void {
		this.notificationService.clear();

		for (let index = 1; index <= 3; index++) {
			this.notificationService.info(
				computed(() => `${this.text('Notification')} ${index}`),
				{
					position: this.position(),
					durationMs: null
				}
			);
		}
	}

	/** Dismisses all active notifications. */
	protected clearNotifications(): void {
		this.notificationService.clear();
	}

	protected showReactiveNotification(): void {
		this.notificationService.clear();

		this.reactiveMessage.set('Initial message');

		this.notificationService.info(
			computed(() => this.text(this.reactiveMessage())),
			{
				durationMs: null
			}
		);
	}

	protected updateReactiveNotification(): void {
		this.reactiveMessage.set('Updated message');
	}

	protected showTranslatedNotification(): void {
		this.notificationService.clear();

		const texts = i18nTextModules['shared-ui-theme'];

		this.notificationService.success(
			{
				key: texts.NotificationContainer.lbl.CloseNotification,
				scope: Scopes.THEME
			},
			{
				title: {
					key: texts.LanguageToggle.lbl.SwitchToEnglish,
					scope: Scopes.THEME
				},
				durationMs: null
			}
		);
	}

	protected toggleLanguage(): void {
		const nextLanguage = this.translocoService.getActiveLang() === 'en' ? 'de' : 'en';

		this.translocoService.setActiveLang(nextLanguage);
	}
}

const meta: Meta<NotificationStoryHostComponent> = {
	title: 'Shared UI/Feedback/Notification',
	component: NotificationStoryHostComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'fullscreen',
		docs: {
			source: {
				language: 'typescript',
				code: `this.notificationService.success('Changes saved.');`
			}
		}
	},
	args: {
		tone: 'info',
		message: 'This is a notification.',
		title: '',
		position: 'top-right',
		durationMs: 4000,
		useDefaultDuration: true,
		persistent: false
	},
	argTypes: {
		tone: {
			control: 'select',
			options: NOTIFICATION_TONES,
			description: 'Visual and semantic notification variant.'
		},
		message: {
			control: 'text',
			description: 'Already translated notification message.'
		},
		title: {
			control: 'text',
			description: 'Optional notification title.'
		},
		position: {
			control: 'select',
			options: NOTIFICATION_POSITIONS,
			description: 'Position within the viewport.'
		},
		durationMs: {
			control: {
				type: 'number',
				min: 0,
				step: 500
			},
			description: 'Custom duration in milliseconds.',
			if: {
				arg: 'useDefaultDuration',
				truthy: false
			}
		},
		useDefaultDuration: {
			control: 'boolean',
			description: 'Uses the default duration of the selected tone.'
		},
		persistent: {
			control: 'boolean',
			description: 'Disables automatic dismissal.'
		}
	}
};

export default meta;

type Story = StoryObj<NotificationStoryHostComponent>;

export const Playground: Story = {};

export const Variants: Story = {
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(canvas.getByRole('button', { name: local('Show all variants', 'Alle Varianten anzeigen') }));

		await waitFor(async () => {
			await expect(canvas.getByText(local('Information is available.', 'Informationen sind verfügbar.'))).toBeVisible();
			await expect(canvas.getByText(local('The operation was successful.', 'Der Vorgang war erfolgreich.'))).toBeVisible();
			await expect(
				canvas.getByText(local('Please check your configuration.', 'Bitte überprüfen Sie Ihre Konfiguration.'))
			).toBeVisible();
			await expect(canvas.getByRole('alert')).toBeVisible();
		});

		await expect(canvas.getByRole('alert')).toHaveTextContent(local('The operation failed.', 'Der Vorgang ist fehlgeschlagen.'));

		await expect(canvas.getAllByRole('status')).toHaveLength(3);
	}
};

export const Positions: Story = {
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(canvas.getByRole('button', { name: local('Show all positions', 'Alle Positionen anzeigen') }));

		await Promise.all(
			NOTIFICATION_POSITIONS.map(async (position) => {
				await waitFor(async () => {
					const message = canvas.getByText(local(positionLabel(position), germanPositions[position]), { exact: true });

					await expect(message).toBeVisible();
					await expect(message.closest('[data-position]')).toHaveAttribute('data-position', position);
				});
			})
		);
	}
};

export const Stacking: Story = {
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(canvas.getByRole('button', { name: local('Show stack', 'Stapel anzeigen') }));

		const notifications = canvas.getAllByRole('status');

		await expect(notifications).toHaveLength(3);

		await expect(notifications[0]).toHaveTextContent(local('Notification 1', 'Benachrichtigung 1'));
		await expect(notifications[1]).toHaveTextContent(local('Notification 2', 'Benachrichtigung 2'));
		await expect(notifications[2]).toHaveTextContent(local('Notification 3', 'Benachrichtigung 3'));

		await expect(notifications[0].closest('[data-position]')).toBe(notifications[2].closest('[data-position]'));

		const closeButtons = await canvas.findAllByRole('button', { name: /close notification|benachrichtigung schließen/i });
		await expect(closeButtons).toHaveLength(3);
	}
};

export const AutomaticDismissal: Story = {
	args: {
		tone: 'success',
		message: 'Automatically dismissed notification.',
		useDefaultDuration: false,
		durationMs: 1000
	},
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(canvas.getByRole('button', { name: local('Show notification', 'Benachrichtigung anzeigen') }));

		await expect(canvas.getByRole('status')).toHaveTextContent(
			local('Automatically dismissed notification.', 'Automatisch ausgeblendete Benachrichtigung.')
		);

		await waitFor(
			async () => {
				await expect(
					canvas.queryByText(local('Automatically dismissed notification.', 'Automatisch ausgeblendete Benachrichtigung.'))
				).not.toBeInTheDocument();
			},
			{ timeout: 3000 }
		);
	}
};

export const Persistent: Story = {
	args: {
		tone: 'error',
		title: 'Persistent error',
		message: 'Dismiss this notification manually.',
		persistent: true
	},
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(
			canvas.getByRole('button', {
				name: local('Show notification', 'Benachrichtigung anzeigen')
			})
		);

		await expect(canvas.getByRole('alert')).toHaveTextContent(
			local('Dismiss this notification manually.', 'Schließen Sie diese Benachrichtigung manuell.')
		);

		const closeButton = await canvas.findByRole('button', {
			name: /close notification|benachrichtigung schließen/i
		});

		await waitFor(async () => {
			await expect(closeButton).toBeVisible();
		});

		await userEvent.click(closeButton);

		await waitFor(async () => {
			await expect(canvas.queryByRole('alert')).not.toBeInTheDocument();
		});
	}
};

export const PauseOnHover: Story = {
	args: {
		tone: 'info',
		message: 'Hover to pause automatic dismissal.',
		useDefaultDuration: false,
		durationMs: 2000
	},
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(canvas.getByRole('button', { name: local('Show notification', 'Benachrichtigung anzeigen') }));

		const notification = canvas.getByRole('status');

		await userEvent.hover(notification);

		await new Promise<void>((resolve) => {
			setTimeout(resolve, 2200);
		});

		await expect(notification).toBeVisible();

		await userEvent.unhover(notification);

		await waitFor(
			async () => {
				await expect(
					canvas.queryByText(
						local(
							'Hover to pause automatic dismissal.',
							'Mauszeiger darüber bewegen, um das automatische Ausblenden anzuhalten.'
						)
					)
				).not.toBeInTheDocument();
			},
			{ timeout: 4000 }
		);
	}
};

export const PauseOnFocus: Story = {
	args: {
		tone: 'info',
		message: 'Keyboard focus pauses automatic dismissal.',
		useDefaultDuration: false,
		durationMs: 2000
	},
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(canvas.getByRole('button', { name: local('Show notification', 'Benachrichtigung anzeigen') }));

		// Tab through the remaining host buttons to the notification close button.
		await userEvent.keyboard('{Tab}{Tab}{Tab}{Tab}{Tab}');

		const closeButton = await canvas.findByRole('button', {
			name: /close notification|benachrichtigung schließen/i
		});

		await expect(closeButton).toHaveFocus();

		await new Promise<void>((resolve) => {
			setTimeout(resolve, 2200);
		});

		await expect(canvas.getByRole('status')).toBeVisible();

		await userEvent.tab({ shift: true });

		await expect(closeButton).not.toHaveFocus();

		await waitFor(
			async () => {
				await expect(
					canvas.queryByText(
						local('Keyboard focus pauses automatic dismissal.', 'Der Tastaturfokus unterbricht das automatische Ausblenden.')
					)
				).not.toBeInTheDocument();
			},
			{ timeout: 4000 }
		);
	}
};

export const ClearAll: Story = {
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(canvas.getByRole('button', { name: local('Show all variants', 'Alle Varianten anzeigen') }));

		await expect(canvas.getAllByRole('status')).toHaveLength(3);

		await waitFor(async () => {
			await expect(canvas.getByRole('alert')).toBeVisible();
		});

		await userEvent.click(canvas.getByRole('button', { name: local('Clear notifications', 'Benachrichtigungen löschen') }));

		await waitFor(async () => {
			await expect(canvas.queryAllByRole('status')).toHaveLength(0);
			await expect(canvas.queryByRole('alert')).not.toBeInTheDocument();
		});
	}
};

export const ReactiveText: Story = {
	args: {
		reactiveDemo: true
	}
};

export const TranslatedNotification: Story = {
	args: {
		translationDemo: true,
		persistent: true
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);
		await userEvent.click(await canvas.findByRole('button', { name: local('Show notification', 'Benachrichtigung anzeigen') }));
		const notification = await canvas.findByRole('status');
		const original = local('This is a notification.', 'Dies ist eine Benachrichtigung.');
		await waitFor(async () => {
			await expect(notification).toBeVisible();
			await expect(notification).toHaveTextContent(original);
		});
		await step('Switch the language of an open notification and restore it', async () => {
			await userEvent.click(await canvas.findByRole('button', { name: /Switch language|Sprache wechseln/ }));
			await waitFor(async () => {
				await expect(notification).toHaveTextContent(local('Dies ist eine Benachrichtigung.', 'This is a notification.'));
			});
			await userEvent.click(await canvas.findByRole('button', { name: /Switch language|Sprache wechseln/ }));
			await waitFor(async () => {
				await expect(notification).toHaveTextContent(original);
			});
		});
	}
};
