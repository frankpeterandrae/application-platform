/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { JsonPipe } from '@angular/common';
import { Component, computed, effect, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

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

const notificationCheckboxes: CheckboxConfig[] = [
	{
		label: 'Email',
		value: 'email',
		checked: true
	},
	{
		label: 'Push',
		value: 'push',
		checked: true
	},
	{
		label: 'SMS',
		value: 'sms'
	}
];

const activityCheckboxes: CheckboxConfig[] = [
	{
		label: 'Direct messages',
		value: 'messages',
		checked: true
	},
	{
		label: 'Replies to my comments',
		value: 'replies'
	},
	{
		label: 'Changes to tasks that I have created or subscribed to myself',
		value: 'changes',
		checked: true
	},
	{
		label: 'Team announcements',
		value: 'announcements',
		disabled: true
	}
];

const weekdayCheckboxes: CheckboxConfig[] = [
	{ label: 'Monday', value: 'monday' },
	{ label: 'Tuesday', value: 'tuesday' },
	{ label: 'Wednesday', value: 'wednesday' },
	{ label: 'Thursday', value: 'thursday' },
	{ label: 'Friday', value: 'friday' }
];

/**
 * Storybook host demonstrating standalone checkbox groups
 * and integration with Angular Reactive Forms.
 */
@Component({
	selector: 'theme-checkbox-group-story-host',
	imports: [CheckboxGroupComponent, ReactiveFormsModule, JsonPipe],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1" [style.max-inline-size]="maxWidth() || null">
			@if (useReactiveForms()) {
				<theme-checkbox-group
					[label]="text(label())"
					[description]="text(description())"
					[orientation]="orientation()"
					[checkboxes]="localizedOptions()"
					[error]="control.invalid && (control.touched || showErrorsImmediately()) ? text(error()) : ''"
					[formControl]="control"
					(changeCheckbox)="changeCheckbox.emit($event)"
					[selectAllLabel]="text(selectAllLabel())"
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
					[description]="text(description())"
					[orientation]="orientation()"
					[checkboxes]="localizedOptions()"
					[disabled]="disabled()"
					[error]="text(error())"
					(changeCheckbox)="changeCheckbox.emit($event)"
					[selectAllLabel]="text(selectAllLabel())"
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
	public readonly showErrorsImmediately = input(false);
	public readonly description = input('');
	public readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
	public readonly disabled = input(false);
	public readonly error = input('');
	public readonly maxWidth = input('');
	public readonly selectAllLabel = input('');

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
A group of native checkboxes sharing a common selection model.

CheckboxGroupComponent supports horizontal and vertical layouts,
optional descriptions, validation messages, partial selection
and Angular Reactive Forms.

## Import

\`\`\`typescript
import {
  CheckboxGroupComponent,
  type CheckboxConfig
} from '@application-platform/shared-ui-theme';
\`\`\`

Add CheckboxGroupComponent to the imports of your Angular component.

## Configuration

\`\`\`typescript
protected readonly notifications: CheckboxConfig[] = [
  {
    label: 'Email',
    value: 'email',
    checked: true
  },
  {
    label: 'Push notifications',
    value: 'push'
  },
  {
    label: 'SMS',
    value: 'sms',
    disabled: true
  }
];
\`\`\`

Each option requires a label and a unique value within its group.

The id, checked and disabled properties are optional.

Explicit option IDs are prefixed with the generated group ID.
Checkboxes without an explicit ID receive an automatically
generated control ID.

Provide translated labels and descriptions.

## Basic usage

\`\`\`html
<theme-checkbox-group
  label="Notification channels"
  description="Multiple selections are possible."
  [checkboxes]="notifications"
  (changeCheckbox)="onCheckboxChange($event)" />
\`\`\`

## Layout

The orientation input supports horizontal and vertical layouts.

- Horizontal is the default and wraps options when space is limited.
- Vertical displays each checkbox on a separate row.
- Long labels wrap within the available container width.

\`\`\`html
<theme-checkbox-group
  label="Notification channels"
  orientation="vertical"
  [checkboxes]="notifications" />
\`\`\`

## Select all and partial selection

Provide selectAllLabel to display a parent checkbox.

\`\`\`html
<theme-checkbox-group
  label="Notification channels"
  selectAllLabel="Select all channels"
  orientation="vertical"
  [checkboxes]="notifications" />
\`\`\`

The parent checkbox automatically reflects the selection of
enabled options.

- Unchecked when no enabled options are selected.
- Indeterminate when some enabled options are selected.
- Checked when all enabled options are selected.
- Disabled when no selectable options are available.

Selecting or clearing all options preserves disabled selections.

The parent checkbox is excluded from the form value.

## Reactive Forms

Import ReactiveFormsModule from @angular/forms and add it to the
imports of the consuming component.

\`\`\`typescript
import { FormControl, Validators } from '@angular/forms';

protected readonly notificationsControl = new FormControl<string[]>(
  ['email'],
  {
    nonNullable: true,
    validators: [Validators.required]
  }
);
\`\`\`

\`\`\`html
<theme-checkbox-group
  label="Notification channels"
  [checkboxes]="notifications"
  [formControl]="notificationsControl"
  [error]="notificationsControl.invalid && notificationsControl.touched
    ? 'Select at least one option.'
    : ''" />
\`\`\`

The form value is a string array containing the selected option values.

## Initial values and reset

Without Angular forms, checked properties define the initial selection.

When using Angular forms, the FormControl determines the selection.
Programmatic values take precedence over configured defaults.

- Writing an empty array clears the selection.
- Writing null or undefined clears the selection.
- A non-nullable FormControl resets to its configured default value.
- Programmatic updates do not emit changeCheckbox.

## Validation

Use Validators.required to require at least one selected value.

The consuming form determines when to display validation messages.
A non-empty error input activates the invalid state and displays
the corresponding error message while the group is enabled.

Custom validators can enforce additional selection requirements.

## Disabled state

Individual options can be disabled through CheckboxConfig.

Disable the entire group using the disabled input or the associated
FormControl. Existing selections are preserved.

## Events

The changeCheckbox output emits the changed CheckboxConfig,
including its updated checked state.

\`\`\`typescript
protected onCheckboxChange(checkbox: CheckboxConfig): void {
  // Handle the changed option.
}
\`\`\`

A select-all action emits one changeCheckbox event for each changed
option and propagates the complete selection to Angular forms once.

Use the FormControl to observe the complete selection.

## Accessibility

- Related checkboxes are grouped using fieldset and legend.
- Each checkbox has an associated native label.
- Descriptions and validation messages are linked using aria-describedby.
- Validation errors are announced using role="alert".
- Tab moves between enabled checkboxes.
- Space toggles the focused checkbox.
- Partial selections use the native indeterminate state.

## Migration

- CheckboxColorDefinition and the color configuration property have been removed.
- Checkboxes automatically use the active application theme.
- The required configuration property has been removed. Configure validation
  through the associated FormControl instead.
- Option IDs are now optional and scoped to their checkbox group.
- Each option must provide a unique value within its group.

## Storybook controls

Controls in the Reactive Forms and Layout story host categories
configure the examples and are not component inputs.
			`
			},
			source: {
				language: 'html',
				code: `<theme-checkbox-group
	label="Notification channels"
	description="Multiple selections are possible."
	[checkboxes]="notifications"
	(changeCheckbox)="onCheckboxChange($event)"
/>`
			}
		}
	},
	args: {
		label: 'Options',
		description: '',
		orientation: 'horizontal',
		checkboxes: defaultCheckboxes,
		disabled: false,
		error: '',
		maxWidth: '',
		useReactiveForms: false,
		initialValue: [],
		formDisabled: false,
		showFormState: false,
		required: false,
		changeCheckbox: fn(),
		showErrorsImmediately: false,
		selectAllLabel: ''
	},
	argTypes: {
		label: {
			control: 'text',
			description: 'Visible and accessible group label.'
		},
		description: {
			control: 'text',
			description: 'Optional description displayed below the group label.'
		},
		orientation: {
			control: 'inline-radio',
			options: ['horizontal', 'vertical'],
			description: 'Layout direction of the checkbox group.'
		},
		disabled: {
			control: 'boolean',
			description: 'Disables all checkboxes in the group.',
			if: {
				arg: 'useReactiveForms',
				truthy: false
			}
		},
		error: {
			control: 'text',
			description: 'Validation message displayed below the checkbox group.'
		},
		maxWidth: {
			control: 'text',
			description: 'Maximum container width used to demonstrate responsive layouts.',
			table: {
				category: 'Layout (Story Host)'
			}
		},
		checkboxes: {
			control: 'object',
			description: 'Collection of checkbox configurations.',
			table: {
				type: {
					summary: 'CheckboxConfig[]',
					detail: `interface CheckboxConfig {
	label: string;
	id?: string;
	value: string;
	disabled?: boolean;
	checked?: boolean;
}`
				}
			}
		},
		changeCheckbox: {
			action: 'changeCheckbox',
			description: 'Emits the updated configuration of each changed option.',
			table: {
				category: 'Outputs',
				type: {
					summary: 'CheckboxConfig'
				}
			}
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
		},
		showErrorsImmediately: {
			control: 'boolean',
			description: 'Displays validation errors before the control has been touched.',
			if: {
				arg: 'useReactiveForms',
				truthy: true
			},
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		selectAllLabel: {
			control: 'text',
			description: 'Displays a parent checkbox that selects or clears all enabled options. Leave empty to hide it.'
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
	},
	parameters: {
		docs: {
			source: {
				code: `<theme-checkbox-group
	label="Preferences"
	[checkboxes]="preferences"
/>`
			}
		}
	}
};

export const MultipleCheckboxes: Story = {
	args: {
		label: 'Available options',
		checkboxes: defaultCheckboxes
	},
	parameters: {
		docs: {
			source: {
				code: `<theme-checkbox-group
	label="Available options"
	[checkboxes]="options"
/>`
			}
		}
	}
};

export const Preselected: Story = {
	args: {
		label: 'Preselected options',
		checkboxes: defaultCheckboxes.map((checkbox) => ({
			...checkbox,
			checked: checkbox.value === 'a'
		}))
	},
	parameters: {
		docs: {
			description: {
				story: 'Uses the checked property of CheckboxConfig to define the initial selection.'
			},
			source: {
				code: `<theme-checkbox-group
	label="Preselected options"
	[checkboxes]="preselectedOptions"
/>`
			}
		}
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
	},
	parameters: {
		docs: {
			description: {
				story: 'Combines enabled, disabled, checked and unchecked options within a single group.'
			},
			source: {
				code: `<theme-checkbox-group
	label="Checkbox states"
	[checkboxes]="mixedOptions"
/>`
			}
		}
	}
};

export const ReactiveForms: Story = {
	args: {
		label: 'Options',
		useReactiveForms: true,
		initialValue: [],
		required: true,
		showFormState: true,
		error: 'Please select at least one option.'
	},
	parameters: {
		docs: {
			description: {
				story: `
Demonstrates integration with Angular Reactive Forms using
Validators.required.

The validation message appears after the control has been touched
and the selection is empty.

The displayed form state updates automatically during interaction.
			`
			},
			source: {
				language: 'html',
				code: `<theme-checkbox-group
	label="Notifications"
	[checkboxes]="notifications"
	[formControl]="notificationsControl"
	[error]="notificationsControl.invalid && notificationsControl.touched
		? 'Select at least one option.'
		: ''"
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
			await expect(canvas.queryByRole('alert')).toBeNull();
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

		await step('Display the validation error for an empty selection', async () => {
			await expect(group).toHaveAttribute('aria-invalid', 'true');

			await expect(canvas.getByRole('alert')).toHaveTextContent(
				local('Please select at least one option.', 'Bitte wähle mindestens eine Option aus.')
			);
		});

		await step('Clear the validation error after selecting an option', async () => {
			await userEvent.click(optionA);

			await expect(optionA).toBeChecked();
			await expect(group).not.toHaveAttribute('aria-invalid');
			await expect(canvas.queryByRole('alert')).toBeNull();

			await expect(canvas.getByText(local('Valid: true', 'Gültig: ja'))).toBeVisible();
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
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates a group disabled through its Angular FormControl.'
			},
			source: {
				code: `<theme-checkbox-group
	label="Disabled group"
	[checkboxes]="options"
	[formControl]="disabledControl"
/>`
			}
		}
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

export const Horizontal: Story = {
	args: {
		label: 'Notification channels',
		description: 'Multiple selections are possible.',
		checkboxes: notificationCheckboxes
	}
};

export const Vertical: Story = {
	args: {
		label: 'Activities',
		description: 'When would you like to be notified?',
		orientation: 'vertical',
		checkboxes: activityCheckboxes
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays options vertically and aligns wrapped labels with the first line of text.'
			},
			source: {
				code: `<theme-checkbox-group
	label="Activities"
	description="When would you like to be notified?"
	orientation="vertical"
	[checkboxes]="activities"
/>`
			}
		}
	}
};

export const LongLabels: Story = {
	args: {
		label: 'Activities',
		description: 'When would you like to be notified?',
		orientation: 'vertical',
		checkboxes: activityCheckboxes,
		maxWidth: '20rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates multiline labels within a container limited to 20rem.'
			},
			source: {
				code: `<div style="max-inline-size: 20rem">
	<theme-checkbox-group
		label="Activities"
		orientation="vertical"
		[checkboxes]="activities"
	/>
</div>`
			}
		}
	}
};

export const NarrowContainer: Story = {
	args: {
		label: 'Weekdays',
		description: 'Multiple selections are possible.',
		checkboxes: weekdayCheckboxes,
		maxWidth: '18rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Horizontal options wrap automatically based on the available container width.'
			},
			source: {
				code: `<div style="max-inline-size: 18rem">
	<theme-checkbox-group
		label="Weekdays"
		[checkboxes]="weekdays"
	/>
</div>`
			}
		}
	}
};

export const Invalid: Story = {
	args: {
		label: 'Weekdays',
		description: 'Multiple selections are possible.',
		checkboxes: weekdayCheckboxes,
		error: 'Please select at least one option.',
		useReactiveForms: true,
		required: true,
		showErrorsImmediately: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Requires at least one selected option and displays validation errors immediately. Selecting an option clears the error.'
			},
			source: {
				code: `<theme-checkbox-group
	label="Weekdays"
	[checkboxes]="weekdays"
	[formControl]="weekdaysControl"
	[error]="weekdaysControl.invalid ? 'Select at least one option.' : ''"
/>`
			}
		}
	},
	play: async ({ canvas, globals, userEvent, step }) => {
		const local = expectedText(globals);

		const group = canvas.getByRole('group', {
			name: local('Weekdays', 'Wochentage')
		});

		const monday = canvas.getByRole('checkbox', {
			name: local('Monday', 'Montag')
		});

		await step('Display the initial validation error', async () => {
			await expect(group).toHaveAttribute('aria-invalid', 'true');

			await expect(canvas.getByRole('alert')).toHaveTextContent(
				local('Please select at least one option.', 'Bitte wähle mindestens eine Option aus.')
			);

			await expect(group).toHaveAccessibleDescription(
				local(
					'Multiple selections are possible. Please select at least one option.',
					'Mehrfachauswahl ist möglich. Bitte wähle mindestens eine Option aus.'
				)
			);
		});

		await step('Clear the validation error after selecting an option', async () => {
			await userEvent.click(monday);

			await expect(monday).toBeChecked();
			await expect(group).not.toHaveAttribute('aria-invalid');
			await expect(canvas.queryByRole('alert')).toBeNull();

			await expect(group).toHaveAccessibleDescription(local('Multiple selections are possible.', 'Mehrfachauswahl ist möglich.'));
		});

		await step('Restore the validation error after clearing the selection', async () => {
			await userEvent.click(monday);

			await expect(monday).not.toBeChecked();
			await expect(group).toHaveAttribute('aria-invalid', 'true');
			await expect(canvas.getByRole('alert')).toBeVisible();
		});
	}
};

export const Disabled: Story = {
	args: {
		label: 'Notification channels',
		description: 'Multiple selections are possible.',
		checkboxes: notificationCheckboxes,
		disabled: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Disables the complete checkbox group while preserving existing selections.'
			},
			source: {
				code: `<theme-checkbox-group
	label="Notification channels"
	[checkboxes]="notifications"
	[disabled]="true"
/>`
			}
		}
	},
	play: async ({ canvas }) => {
		const checkboxes = canvas.getAllByRole('checkbox');

		for (const checkbox of checkboxes) {
			await expect(checkbox).toBeDisabled();
		}
	}
};

export const PartialSelection: Story = {
	args: {
		label: 'Project reports',
		selectAllLabel: 'All reports',
		orientation: 'vertical',
		checkboxes: [
			{
				label: 'Weekly review',
				value: 'weekly',
				checked: true
			},
			{
				label: 'Monthly report',
				value: 'monthly',
				checked: true
			},
			{
				label: 'Annual overview',
				value: 'annual'
			}
		]
	},
	parameters: {
		docs: {
			description: {
				story: `
The parent checkbox automatically reflects the selection of its
enabled children.

Selecting the parent checkbox while partially selected selects
all enabled options. Selecting it again clears the selection.

Disabled options retain their current state.
			`
			},
			source: {
				code: `<theme-checkbox-group
	label="Project reports"
	selectAllLabel="All reports"
	orientation="vertical"
	[checkboxes]="reports"
/>`
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const selectAll = canvas.getByRole('checkbox', {
			name: local('All reports', 'Alle Berichte')
		});

		const weekly = canvas.getByRole('checkbox', {
			name: local('Weekly review', 'Wochenrückblick')
		});

		const monthly = canvas.getByRole('checkbox', {
			name: local('Monthly report', 'Monatsbericht')
		});

		const annual = canvas.getByRole('checkbox', {
			name: local('Annual overview', 'Jahresübersicht')
		});

		await step('Verify the initial partial selection', async () => {
			await expect(selectAll).toBePartiallyChecked();
			await expect(weekly).toBeChecked();
			await expect(monthly).toBeChecked();
			await expect(annual).not.toBeChecked();
		});

		await step('Select all reports', async () => {
			await userEvent.click(selectAll);

			await expect(selectAll).toBeChecked();
			await expect(selectAll).not.toBePartiallyChecked();
			await expect(weekly).toBeChecked();
			await expect(monthly).toBeChecked();
			await expect(annual).toBeChecked();
		});

		await step('Clear all reports', async () => {
			await userEvent.click(selectAll);

			await expect(selectAll).not.toBeChecked();
			await expect(selectAll).not.toBePartiallyChecked();
			await expect(weekly).not.toBeChecked();
			await expect(monthly).not.toBeChecked();
			await expect(annual).not.toBeChecked();
		});

		await step('Restore the partial selection', async () => {
			await userEvent.click(weekly);
			await userEvent.click(monthly);

			await expect(selectAll).toBePartiallyChecked();
		});
	}
};
