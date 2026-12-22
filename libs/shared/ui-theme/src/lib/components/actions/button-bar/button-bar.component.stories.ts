/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { argsToTemplate, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { ButtonColorDefinition, IconDefinition } from '../../../enums';
import type { ButtonConfigModel } from '../../../model';
import { expectedText, StoryTextPipe } from '../../../story-text';

import { ButtonBarComponent } from './button-bar.component';

const actionButtons: ButtonConfigModel[] = [
	{
		buttonText: 'Cancel',
		color: ButtonColorDefinition.DEFAULT,
		callback: fn()
	},
	{
		buttonText: 'Save',
		color: ButtonColorDefinition.PRIMARY,
		icon: IconDefinition.CHECK,
		callback: fn()
	}
];

const navigationButtons: ButtonConfigModel[] = [
	{
		buttonText: 'Previous',
		color: ButtonColorDefinition.DEFAULT,
		icon: IconDefinition.CARET_LEFT,
		callback: fn()
	},
	{
		buttonText: 'Next',
		color: ButtonColorDefinition.PRIMARY,
		icon: IconDefinition.CARET_RIGHT,
		iconEnd: true,
		callback: fn()
	}
];

const multipleActionsButtons: ButtonConfigModel[] = [
	{
		buttonText: 'Delete',
		color: ButtonColorDefinition.DANGER,
		icon: IconDefinition.TRASH_CAN,
		callback: fn()
	},
	{
		buttonText: 'Edit',
		color: ButtonColorDefinition.INFO,
		icon: IconDefinition.BRUSH,
		callback: fn()
	}
];

const meta: Meta<ButtonBarComponent> = {
	title: 'Shared UI/Actions/Button Bar',
	component: ButtonBarComponent,
	render: (args) => ({
		props: args,
		moduleMetadata: { imports: [StoryTextPipe] },
		template: `<theme-button-bar [buttons]="buttons | storyText" ${argsToTemplate(args, { exclude: ['buttons'] })} />`
	}),
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { ButtonBarComponent, ButtonColorDefinition, type ButtonConfigModel } from '@application-platform/shared-ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

Renders an ordered collection of configured buttons.

## Configuration

\`\`\`typescript
protected readonly buttons: ButtonConfigModel[] = [
  { buttonText: 'Cancel', color: ButtonColorDefinition.DEFAULT,
    callback: () => this.cancel() },
  { buttonText: 'Save', color: ButtonColorDefinition.PRIMARY,
    callback: () => this.save() }
];
\`\`\`

\`\`\`html
<theme-button-bar [buttons]="buttons" />
\`\`\`

Each configuration supports optional icon, iconEnd, disabled, color and native button type. Use computed configurations for reactive labels or disabled states. Keep callbacks in the consuming component. Provide meaningful visible labels; the current model has no ariaLabel property.
				`
			}
		}
	},
	args: {
		buttons: actionButtons
	},
	argTypes: {
		buttons: {
			control: 'object',
			description: 'Ordered collection of button configurations.',
			table: {
				type: {
					summary: 'ButtonConfigModel[]',
					detail: `interface ButtonConfigModel {
	buttonText: string;
	icon?: IconDefinition;
	color?: ButtonColorDefinition;
	iconEnd?: boolean;
	disabled?: boolean;
	type?: 'submit' | 'reset' | 'button';
	callback: () => void;
}`
				}
			}
		}
	}
};

export default meta;

type Story = StoryObj<ButtonBarComponent>;

export const Playground: Story = {};

export const ActionButtons: Story = {
	args: {
		buttons: actionButtons
	},
	play: async ({ canvas, userEvent, args, step, globals }) => {
		const local = expectedText(globals);
		const cancel = canvas.getByRole('button', {
			name: local('Cancel', 'Abbrechen')
		});

		const save = canvas.getByRole('button', {
			name: local('Save', 'Speichern')
		});

		await step('Execute the cancel action', async () => {
			await userEvent.click(cancel);

			await expect(args.buttons[0].callback).toHaveBeenCalledOnce();
			await expect(args.buttons[1].callback).not.toHaveBeenCalled();
		});

		await step('Execute the save action', async () => {
			await userEvent.click(save);

			await expect(args.buttons[1].callback).toHaveBeenCalledOnce();
			await expect(args.buttons[0].callback).toHaveBeenCalledOnce();
		});
	}
};

export const NavigationButtons: Story = {
	args: {
		buttons: navigationButtons
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const previous = canvas.getByRole('button', {
			name: local('Previous', 'Zurück')
		});

		const next = canvas.getByRole('button', {
			name: local('Next', 'Weiter')
		});

		await step('Focus the previous button', async () => {
			await userEvent.tab();

			await expect(previous).toHaveFocus();
		});

		await step('Focus the next button', async () => {
			await userEvent.tab();

			await expect(next).toHaveFocus();
		});

		await step('Navigate backwards using Shift+Tab', async () => {
			await userEvent.tab({ shift: true });

			await expect(previous).toHaveFocus();
		});
	}
};

export const MultipleActions: Story = {
	args: {
		buttons: multipleActionsButtons
	}
};

export const DisabledAction: Story = {
	args: {
		buttons: [
			{
				buttonText: 'Cancel',
				color: ButtonColorDefinition.DEFAULT,
				callback: fn()
			},
			{
				buttonText: 'Save',
				color: ButtonColorDefinition.PRIMARY,
				icon: IconDefinition.CHECK,
				disabled: true,
				callback: fn()
			}
		]
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const cancel = canvas.getByRole('button', {
			name: local('Cancel', 'Abbrechen')
		});

		const save = canvas.getByRole('button', {
			name: local('Save', 'Speichern')
		});

		await step('Verify the available actions', async () => {
			await expect(cancel).toBeEnabled();
			await expect(save).toBeDisabled();
		});

		await step('Skip the disabled button during keyboard navigation', async () => {
			await userEvent.tab();

			await expect(cancel).toHaveFocus();

			await userEvent.tab();

			await expect(save).not.toHaveFocus();
		});
	}
};
