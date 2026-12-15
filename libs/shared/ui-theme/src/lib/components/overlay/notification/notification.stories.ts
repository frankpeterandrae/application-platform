/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Scopes } from '@application-platform/shared-ui';
import { TranslocoService } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

import { i18nTextModules } from '../../../i18n/i18n';

import { NotificationContainerComponent } from './notification-container.component';
import type { NotificationOptions, NotificationPosition, NotificationTone } from './notification.model';
import { NotificationService } from './notification.service';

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
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NotificationContainerComponent],
	providers: [NotificationService],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			<div class="fpa-flex fpa-gap-1">
				<button type="button" (click)="showNotification()">Show notification</button>

				<button type="button" (click)="showVariants()">Show all variants</button>

				<button type="button" (click)="showPositions()">Show all positions</button>

				<button type="button" (click)="showStack()">Show stack</button>

				<button type="button" (click)="clearNotifications()">Clear notifications</button>
			</div>
		</div>

		@if (reactiveDemo()) {
			<div class="fpa-flex fpa-gap-2 fpa-mt-1">
				<button type="button" (click)="showReactiveNotification()">Show reactive notification</button>

				<button type="button" (click)="updateReactiveNotification()">Update message</button>
			</div>
		}

		@if (translationDemo()) {
			<div class="fpa-flex fpa-gap-2 fpa-mt-1">
				<button type="button" (click)="showTranslatedNotification()">Show translated notification</button>

				<button type="button" (click)="toggleLanguage()">Switch language ({{ currentLanguage() }})</button>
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
	private readonly notificationService = inject(NotificationService);
	private readonly translocoService = inject(TranslocoService);

	private readonly reactiveMessage = signal('Initial message');

	protected readonly currentLanguage = signal(this.translocoService.getActiveLang());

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
			options.title = this.title();
		}

		if (this.persistent()) {
			options.durationMs = null;
		} else if (!this.useDefaultDuration()) {
			options.durationMs = this.durationMs();
		}

		this.notificationService.show(this.tone(), this.message(), options);
	}

	/** Displays all supported notification tones. */
	protected showVariants(): void {
		this.notificationService.clear();

		this.notificationService.info('Information is available.', {
			title: 'Information',
			durationMs: null
		});

		this.notificationService.success('The operation was successful.', {
			title: 'Success',
			durationMs: null
		});

		this.notificationService.warning('Please check your configuration.', {
			title: 'Warning',
			durationMs: null
		});

		this.notificationService.error('The operation failed.', {
			title: 'Error'
		});
	}

	/** Displays a persistent notification at every supported position. */
	protected showPositions(): void {
		this.notificationService.clear();

		for (const position of NOTIFICATION_POSITIONS) {
			this.notificationService.info(position, {
				position,
				durationMs: null
			});
		}
	}

	/** Displays multiple notifications at the selected position. */
	protected showStack(): void {
		this.notificationService.clear();

		for (let index = 1; index <= 3; index++) {
			this.notificationService.info(`Notification ${index}`, {
				position: this.position(),
				durationMs: null
			});
		}
	}

	/** Dismisses all active notifications. */
	protected clearNotifications(): void {
		this.notificationService.clear();
	}

	protected showReactiveNotification(): void {
		this.notificationService.clear();

		this.reactiveMessage.set('Initial message');

		this.notificationService.info(this.reactiveMessage, {
			durationMs: null
		});
	}

	protected updateReactiveNotification(): void {
		this.reactiveMessage.set('Updated message');
	}

	protected showTranslatedNotification(): void {
		this.notificationService.clear();

		const texts = i18nTextModules['shared-ui-theme'];

		this.notificationService.success(
			{
				key: texts.NotificationContainerComponent.lbl.CloseNotification,
				scope: Scopes.THEME
			},
			{
				title: {
					key: texts.LanguageToggleComponent.lbl.SwitchToEnglish,
					scope: Scopes.THEME
				},
				durationMs: null
			}
		);
	}

	protected toggleLanguage(): void {
		const nextLanguage = this.translocoService.getActiveLang() === 'en' ? 'de' : 'en';

		this.translocoService.setActiveLang(nextLanguage);
		this.currentLanguage.set(nextLanguage);
	}
}

const meta: Meta<NotificationStoryHostComponent> = {
	title: 'Shared UI/Feedback/Notification',
	component: NotificationStoryHostComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'fullscreen'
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
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show all variants' }));

		await waitFor(async () => {
			await expect(canvas.getByText('Information is available.')).toBeVisible();
			await expect(canvas.getByText('The operation was successful.')).toBeVisible();
			await expect(canvas.getByText('Please check your configuration.')).toBeVisible();
			await expect(canvas.getByRole('alert')).toBeVisible();
		});

		await expect(canvas.getByRole('alert')).toHaveTextContent('The operation failed.');

		await expect(canvas.getAllByRole('status')).toHaveLength(3);
	}
};

export const Positions: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show all positions' }));

		await Promise.all(
			NOTIFICATION_POSITIONS.map(async (position) => {
				await waitFor(async () => {
					const message = canvas.getByText(position, { exact: true });

					await expect(message).toBeVisible();
					await expect(message.closest('[data-position]')).toHaveAttribute('data-position', position);
				});
			})
		);
	}
};

export const Stacking: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show stack' }));

		const notifications = canvas.getAllByRole('status');

		await expect(notifications).toHaveLength(3);

		await expect(notifications[0]).toHaveTextContent('Notification 1');
		await expect(notifications[1]).toHaveTextContent('Notification 2');
		await expect(notifications[2]).toHaveTextContent('Notification 3');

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
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show notification' }));

		await expect(canvas.getByRole('status')).toHaveTextContent('Automatically dismissed notification.');

		await waitFor(
			async () => {
				await expect(canvas.queryByText('Automatically dismissed notification.')).not.toBeInTheDocument();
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
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show notification' }));

		await expect(canvas.getByRole('alert')).toHaveTextContent('Dismiss this notification manually.');

		const closeButton = canvas.getByRole('button', {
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
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show notification' }));

		const notification = canvas.getByRole('status');

		await userEvent.hover(notification);

		await new Promise<void>((resolve) => {
			setTimeout(resolve, 2200);
		});

		await expect(notification).toBeVisible();

		await userEvent.unhover(notification);

		await waitFor(
			async () => {
				await expect(canvas.queryByText('Hover to pause automatic dismissal.')).not.toBeInTheDocument();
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
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show notification' }));

		// Tab through the remaining host buttons to the notification close button.
		await userEvent.keyboard('{Tab}{Tab}{Tab}{Tab}{Tab}');

		const closeButton = canvas.getByRole('button', {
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
				await expect(canvas.queryByText('Keyboard focus pauses automatic dismissal.')).not.toBeInTheDocument();
			},
			{ timeout: 4000 }
		);
	}
};

export const ClearAll: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: 'Show all variants' }));

		await expect(canvas.getAllByRole('status')).toHaveLength(3);

		await waitFor(async () => {
			await expect(canvas.getByRole('alert')).toBeVisible();
		});

		await userEvent.click(canvas.getByRole('button', { name: 'Clear notifications' }));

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
		translationDemo: true
	}
};
