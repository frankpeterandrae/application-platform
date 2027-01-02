/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input, signal } from '@angular/core';
import { translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';

import { IconDefinition } from '../../enums';
import { expectedText } from '../../story-text';

type AccessibilityMode = 'focus' | 'keyboard' | 'accessible-names' | 'status' | 'disabled';

@Component({
	selector: 'theme-accessibility-story',
	imports: [FastSvgComponent],
	template: `
		@switch (mode()) {
			@case ('focus') {
				<div class="fpa-flex fpa-flex-column fpa-gap-1">
					<button type="button" class="example-button">
						{{ actionLabel() }}
					</button>

					<label class="fpa-flex fpa-flex-column fpa-gap-05">
						{{ nameLabel() }}
						<input type="text" class="example-input" />
					</label>

					<label class="fpa-flex fpa-flex-column fpa-gap-05">
						{{ descriptionLabel() }}
						<textarea class="example-input" rows="3"></textarea>
					</label>

					<label class="fpa-flex fpa-flex-column fpa-gap-05">
						{{ selectionLabel() }}

						<select class="example-input">
							<option value="a">A</option>
							<option value="b">B</option>
						</select>
					</label>

					<label class="fpa-flex fpa-flex-align-items-center fpa-gap-05">
						<input type="checkbox" />
						{{ optionLabel() }}
					</label>
				</div>
			}

			@case ('keyboard') {
				<div class="fpa-flex fpa-flex-wrap fpa-gap-1">
					@for (item of items; track item) {
						<button type="button" class="example-button" (click)="selected.set(item)">
							{{ item }}
						</button>
					}
				</div>

				<p role="status" class="fpa-mt-1">{{ selectedLabel() }}: {{ selected() }}</p>
			}

			@case ('accessible-names') {
				<div class="fpa-flex fpa-flex-wrap fpa-gap-1">
					<button
						type="button"
						class="example-button fpa-flex
							fpa-flex-align-items-center fpa-gap-05"
					>
						<fast-svg [name]="icons.CHECK" [size]="'24'" aria-hidden="true" />

						{{ saveLabel() }}
					</button>

					<button type="button" class="example-button" [attr.aria-label]="closeLabel()">
						<fast-svg [name]="icons.CLOSE" [size]="'24'" aria-hidden="true" />
					</button>
				</div>
			}

			@case ('status') {
				<div class="fpa-flex fpa-flex-column fpa-gap-1">
					@for (status of statuses; track status.color) {
						<div
							class="status-example fpa-flex
								fpa-flex-align-items-center fpa-gap-05 fpa-p-1"
							[style.color]="'var(--fpa-' + status.color + ')'"
						>
							<fast-svg [name]="status.icon" [size]="'24'" aria-hidden="true" />

							<span class="fpa-text">{{ status.label() }}</span>
						</div>
					}
				</div>
			}

			@case ('disabled') {
				<div class="fpa-flex fpa-flex-wrap fpa-gap-1">
					<button type="button" class="example-button" (click)="selected.set('A')">A</button>

					<button type="button" class="example-button" disabled>B</button>

					<button type="button" class="example-button" (click)="selected.set('C')">C</button>
				</div>

				<p role="status" class="fpa-mt-1">{{ selectedLabel() }}: {{ selected() }}</p>
			}
		}
	`,
	styles: `
		:host {
			display: block;
			padding: 1rem;
			color: var(--fpa-text);
			background: var(--fpa-surface);
		}

		.example-button {
			padding: 0.75rem 1rem;
			border: 1px solid var(--fpa-border);
			border-radius: 0.5rem;
			background: var(--fpa-raised);
			color: var(--fpa-text);
			font: inherit;
			cursor: pointer;
		}

		.example-button:disabled {
			background: var(--fpa-disabled);
			color: var(--fpa-disabled-text);
			cursor: default;
		}

		.example-input {
			width: 100%;
			padding: 0.75rem;
			border: 1px solid var(--fpa-border);
			border-radius: 0.25rem;
			background: var(--fpa-surface);
			color: var(--fpa-text);
			font: inherit;
		}

		.status-example {
			border: 1px solid currentColor;
			border-radius: 0.5rem;
		}
	`
})
class AccessibilityStoryComponent {
	public readonly mode = input<AccessibilityMode>('focus');

	protected readonly icons = IconDefinition;
	protected readonly items = ['A', 'B', 'C'];
	protected readonly selected = signal('—');

	protected readonly actionLabel = translateSignal('storybook.accessibility.action');

	protected readonly nameLabel = translateSignal('storybook.accessibility.name');

	protected readonly descriptionLabel = translateSignal('storybook.accessibility.description');

	protected readonly selectionLabel = translateSignal('storybook.accessibility.selection');

	protected readonly optionLabel = translateSignal('storybook.accessibility.option');

	protected readonly selectedLabel = translateSignal('storybook.accessibility.selected');

	protected readonly saveLabel = translateSignal('storybook.accessibility.save');

	protected readonly closeLabel = translateSignal('storybook.accessibility.close');

	protected readonly statuses = [
		{
			color: 'info',
			icon: IconDefinition.INFO,
			label: translateSignal('storybook.accessibility.info')
		},
		{
			color: 'success',
			icon: IconDefinition.CHECK,
			label: translateSignal('storybook.accessibility.success')
		},
		{
			color: 'warning',
			icon: IconDefinition.ATTENTION,
			label: translateSignal('storybook.accessibility.warning')
		},
		{
			color: 'danger',
			icon: IconDefinition.ERROR,
			label: translateSignal('storybook.accessibility.error')
		}
	];
}

const meta: Meta<AccessibilityStoryComponent> = {
	title: 'Foundations/Accessibility',
	component: AccessibilityStoryComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded',
		controls: {
			disable: true
		}
	},
	argTypes: {
		mode: {
			control: false
		}
	}
};

export default meta;

type Story = StoryObj<AccessibilityStoryComponent>;

export const FocusVisible: Story = {
	args: {
		mode: 'focus'
	}
};

export const KeyboardNavigation: Story = {
	args: {
		mode: 'keyboard'
	},
	play: async ({ canvas, userEvent, step }) => {
		const first = canvas.getByRole('button', { name: 'A' });
		const second = canvas.getByRole('button', { name: 'B' });
		const third = canvas.getByRole('button', { name: 'C' });

		await step('Navigate through the buttons', async () => {
			await userEvent.tab();
			await expect(first).toHaveFocus();

			await userEvent.tab();
			await expect(second).toHaveFocus();

			await userEvent.tab();
			await expect(third).toHaveFocus();
		});

		await step('Activate the focused button', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(canvas.getByRole('status')).toHaveTextContent(/:\s*C$/);
		});

		await step('Navigate backwards and activate with Space', async () => {
			await userEvent.tab({ shift: true });
			await expect(second).toHaveFocus();

			await userEvent.keyboard(' ');

			await expect(canvas.getByRole('status')).toHaveTextContent(/:\s*B$/);
		});
	}
};

export const AccessibleNames: Story = {
	args: {
		mode: 'accessible-names'
	},
	play: async ({ canvas, globals }) => {
		const local = expectedText(globals);

		await expect(
			canvas.getByRole('button', {
				name: local('Save', 'Speichern')
			})
		).toBeVisible();

		await expect(
			canvas.getByRole('button', {
				name: local('Close', 'Schließen')
			})
		).toBeVisible();
	}
};

export const StatusIndicators: Story = {
	args: {
		mode: 'status'
	}
};

export const DisabledStates: Story = {
	args: {
		mode: 'disabled'
	},
	play: async ({ canvas, userEvent, step }) => {
		const first = canvas.getByRole('button', { name: 'A' });
		const disabled = canvas.getByRole('button', { name: 'B' });
		const third = canvas.getByRole('button', { name: 'C' });

		await step('Skip the disabled button', async () => {
			await expect(disabled).toBeDisabled();

			await userEvent.tab();
			await expect(first).toHaveFocus();

			await userEvent.tab();
			await expect(third).toHaveFocus();
		});

		await step('Activate the enabled button', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(canvas.getByRole('status')).toHaveTextContent(/:\s*C$/);
		});
	}
};
