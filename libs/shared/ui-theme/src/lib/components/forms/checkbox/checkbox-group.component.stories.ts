/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { JsonPipe } from '@angular/common';
import { Component, computed, effect, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { CheckboxColorDefinition } from '../../../enums';
import { expectedText, storyText } from '../../../story-text';

import type { CheckboxConfig } from './checkbox-config.model';
import { CheckboxGroupComponent } from './checkbox-group.component';

const defaultCheckboxes: CheckboxConfig[] = [
	{
		id: 'option-a',
		label: 'Option A',
		value: 'a'
	},
	{
		id: 'option-b',
		label: 'Option B',
		value: 'b'
	},
	{
		id: 'option-c',
		label: 'Option C',
		value: 'c'
	}
];

const colorCheckboxes: CheckboxConfig[] = Object.values(CheckboxColorDefinition).map((color) => ({
	id: `checkbox-${color}`,
	label: color
		.split('-')
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(' '),
	value: color,
	color,
	checked: true
}));

/**
 * Storybook host demonstrating standalone checkbox groups
 * and integration with Angular Reactive Forms.
 */
@Component({
	selector: 'theme-checkbox-group-story-host',
	imports: [CheckboxGroupComponent, ReactiveFormsModule, JsonPipe],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			@if (useReactiveForms()) {
				<theme-checkbox-group
					[label]="text(label())"
					[checkboxes]="localizedOptions()"
					[formControl]="control"
					(changeCheckbox)="changeCheckbox.emit($event)"
				/>

				@if (showFormState()) {
					<div class="fpa-small">
						<p>{{ text('Value') }}: {{ control.value | json }}</p>
						<p>{{ text('Valid') }}: {{ text(control.valid ? 'true' : 'false') }}</p>
						<p>{{ text('Touched') }}: {{ text(control.touched ? 'true' : 'false') }}</p>
						<p>{{ text('Disabled') }}: {{ text(control.disabled ? 'true' : 'false') }}</p>
					</div>
				}
			} @else {
				<theme-checkbox-group
					[label]="text(label())"
					[checkboxes]="localizedOptions()"
					(changeCheckbox)="changeCheckbox.emit($event)"
				/>
			}
		</div>
	`,
	styles: `
		:host {
			display: block;
			width: 100%;
		}
	`
})
class CheckboxGroupStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('checkbox');
	public readonly label = input('Options');
	public readonly checkboxes = input<CheckboxConfig[]>([]);

	public readonly useReactiveForms = input(false);
	public readonly initialValue = input<string[]>([]);
	public readonly formDisabled = input(false);
	public readonly showFormState = input(false);
	public readonly required = input(false);

	public readonly changeCheckbox = output<CheckboxConfig>();

	protected readonly control = new FormControl<string[]>([], {
		nonNullable: true
	});

	/** @ignore */
	protected readonly localizedOptions = computed(() =>
		this.checkboxes().map((option) => ({ ...option, label: this.text(option.label) }))
	);
	constructor() {
		effect(() => {
			this.control.setValue([...this.initialValue()], {
				emitEvent: false
			});
		});

		effect(() => {
			if (this.formDisabled()) {
				this.control.disable({ emitEvent: false });
			} else {
				this.control.enable({ emitEvent: false });
			}
		});

		effect(() => {
			this.control.setValidators(this.required() ? [Validators.required] : []);

			this.control.updateValueAndValidity({
				emitEvent: false
			});
		});
	}
}

const meta: Meta<CheckboxGroupStoryHostComponent> = {
	title: 'Shared UI/Forms/Checkbox Group',
	component: CheckboxGroupStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { CheckboxGroupComponent, type CheckboxConfig } from '@application-platform/shared-ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

## Configuration

\`\`\`typescript
protected readonly checkboxes: CheckboxConfig[] = [
  { id: 'email', label: 'Email', value: 'email', checked: true },
  { id: 'push', label: 'Push notifications', value: 'push' }
];
\`\`\`

Optional configuration properties are color, disabled, checked and required. Use unique IDs and values and translated labels.

## Reactive Forms

\`\`\`typescript
protected readonly notificationsControl = new FormControl<string[]>(
  ['email'], { nonNullable: true }
);
\`\`\`

Import FormControl and ReactiveFormsModule from @angular/forms and add ReactiveFormsModule to the consuming component imports.

\`\`\`html
<theme-checkbox-group label="Notifications"
  [checkboxes]="checkboxes"
  [formControl]="notificationsControl" />
\`\`\`

The form value is an array of selected values. In standalone usage checked defines the initial selection; any form write (including null or undefined) takes precedence. An empty array clears selection. Use the FormControl to disable the group and configure validation.

The changeCheckbox output emits the changed configuration including its current checked state. Use the FormControl for the complete selection.

## Accessibility

Provide a meaningful group label and individual checkbox labels. Form-related story controls are not component inputs.
				`
			},
			source: {
				code: `<theme-checkbox-group
	[label]="'Options'"
	[checkboxes]="checkboxes"
	(changeCheckbox)="onCheckboxChange($event)"
/>`
			}
		}
	},
	args: {
		label: 'Options',
		checkboxes: defaultCheckboxes,
		useReactiveForms: false,
		initialValue: [],
		formDisabled: false,
		showFormState: false,
		required: false,
		changeCheckbox: fn()
	},
	argTypes: {
		label: {
			control: 'text',
			description: 'Visible and accessible group label.'
		},
		checkboxes: {
			control: 'object',
			description: 'Collection of checkbox configurations.',
			table: {
				type: {
					summary: 'CheckboxConfig[]',
					detail: `interface CheckboxConfig {
	label: string;
	id: string;
	value: string;
	color?: CheckboxColorDefinition;
	disabled?: boolean;
	checked?: boolean;
	required?: boolean;
}`
				}
			}
		},
		changeCheckbox: {
			action: 'changeCheckbox',
			description: 'Emits the changed checkbox configuration ' + 'with its current checked state.'
		},
		useReactiveForms: {
			control: 'boolean',
			description: 'Connects the checkbox group to a FormControl.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		initialValue: {
			control: 'object',
			if: {
				arg: 'useReactiveForms',
				truthy: true
			},
			description: 'Initial array of selected checkbox values.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		formDisabled: {
			control: 'boolean',
			if: {
				arg: 'useReactiveForms',
				truthy: true
			},
			description: 'Disables the entire FormControl.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		required: {
			control: 'boolean',
			if: {
				arg: 'useReactiveForms',
				truthy: true
			},
			description: 'Requires at least one selected value.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		showFormState: {
			control: 'boolean',
			if: {
				arg: 'useReactiveForms',
				truthy: true
			},
			description: 'Displays the current Angular form state.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		}
	}
};

export default meta;

type Story = StoryObj<CheckboxGroupStoryHostComponent>;

export const Playground: Story = {};

export const SingleCheckbox: Story = {
	args: {
		label: 'Preferences',
		checkboxes: [
			{
				id: 'newsletter',
				label: 'Subscribe to newsletter',
				value: 'newsletter'
			}
		]
	}
};

export const MultipleCheckboxes: Story = {
	args: {
		label: 'Available options',
		checkboxes: defaultCheckboxes
	}
};

export const Preselected: Story = {
	args: {
		label: 'Preselected options',
		checkboxes: defaultCheckboxes.map((checkbox) => ({
			...checkbox,
			checked: checkbox.value === 'a'
		}))
	}
};

export const ColorVariants: Story = {
	args: {
		label: 'Checkbox colors',
		checkboxes: colorCheckboxes
	}
};

export const DisabledColorVariants: Story = {
	args: {
		label: 'Disabled checkbox colors',
		checkboxes: colorCheckboxes.map((checkbox) => ({
			...checkbox,
			id: `${checkbox.id}-disabled`,
			disabled: true
		}))
	}
};

export const MixedStates: Story = {
	args: {
		label: 'Checkbox states',
		checkboxes: [
			{
				id: 'unchecked',
				label: 'Unchecked',
				value: 'unchecked'
			},
			{
				id: 'checked',
				label: 'Checked',
				value: 'checked',
				checked: true
			},
			{
				id: 'disabled-unchecked',
				label: 'Disabled unchecked',
				value: 'disabled-unchecked',
				disabled: true
			},
			{
				id: 'disabled-checked',
				label: 'Disabled checked',
				value: 'disabled-checked',
				disabled: true,
				checked: true
			}
		]
	}
};

export const ReactiveForms: Story = {
	args: {
		label: 'Options',
		useReactiveForms: true,
		initialValue: [],
		required: true,
		showFormState: true
	},
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-checkbox-group
	label="Notifications"
	[checkboxes]="checkboxes"
	[formControl]="notificationsControl"
/>`
			}
		}
	},
	play: async ({ canvas, userEvent, args, step, globals }) => {
		const local = expectedText(globals);
		const group = canvas.getByRole('group', {
			name: local('Options', 'Optionen')
		});

		const optionA = canvas.getByRole('checkbox', {
			name: 'Option A'
		});

		const optionB = canvas.getByRole('checkbox', {
			name: 'Option B'
		});

		await step('Verify the initial form state', async () => {
			await expect(group).toBeVisible();

			await expect(optionA).not.toBeChecked();
			await expect(optionB).not.toBeChecked();

			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();
			await expect(canvas.getByText(local('Touched: false', 'Berührt: nein'))).toBeVisible();
		});

		await step('Select the first option using the keyboard', async () => {
			await userEvent.tab();

			await expect(optionA).toHaveFocus();

			await userEvent.keyboard(' ');

			await expect(optionA).toBeChecked();
			await expect(canvas.getByText(local('Valid: true', 'Gültig: ja'))).toBeVisible();
			await expect(canvas.getByText(local('Value: [ "a" ]', 'Wert: [ "a" ]'))).toBeVisible();

			await expect(args.changeCheckbox).toHaveBeenLastCalledWith({
				...defaultCheckboxes[0],
				checked: true
			});
		});

		await step('Select another option', async () => {
			await userEvent.tab();

			await expect(optionB).toHaveFocus();

			await userEvent.keyboard(' ');

			await expect(optionA).toBeChecked();
			await expect(optionB).toBeChecked();

			await expect(canvas.getByText(local('Value: [ "a", "b" ]', 'Wert: [ "a", "b" ]'))).toBeVisible();
		});

		await step('Remove the selected values', async () => {
			await userEvent.click(optionA);
			await userEvent.click(optionB);

			await expect(optionA).not.toBeChecked();
			await expect(optionB).not.toBeChecked();

			await expect(canvas.getByText(local('Value: []', 'Wert: []'))).toBeVisible();
			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();
		});

		await step('Verify the touched form state', async () => {
			await userEvent.tab();

			await expect(canvas.getByText(local('Touched: true', 'Berührt: ja'))).toBeVisible();
		});
	}
};

export const FormDisabled: Story = {
	args: {
		label: 'Disabled group',
		useReactiveForms: true,
		initialValue: ['a'],
		formDisabled: true,
		showFormState: true
	},
	play: async ({ canvas, userEvent }) => {
		const checkboxes = canvas.getAllByRole('checkbox');

		for (const checkbox of checkboxes) {
			await expect(checkbox).toBeDisabled();
		}

		await userEvent.tab();

		for (const checkbox of checkboxes) {
			await expect(checkbox).not.toHaveFocus();
		}
	}
};
