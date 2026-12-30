/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, effect, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { IconDefinition } from '../../../enums';
import { expectedText, storyText } from '../../../story-text';

import { InputComponent } from './input.component';

/**
 * Storybook host demonstrating the input component
 * and its integration with Angular Reactive Forms.
 */
@Component({
	selector: 'theme-input-story-host',
	imports: [InputComponent, ReactiveFormsModule],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			<theme-input
				[id]="id()"
				[label]="text(label())"
				[type]="type()"
				[placeholder]="text(placeholder())"
				[icon]="icon()"
				[isDynamic]="isDynamic()"
				[darkText]="darkText()"
				[disabled]="disabled()"
				[step]="step()"
				[min]="min()"
				[max]="max()"
				[formControl]="control"
				(valueChange)="valueChange.emit($event)"
			/>

			@if (showFormState()) {
				<div class="fpa-small">
					<p>{{ text('Value') }}: {{ control.value }}</p>
					<p>{{ text('Valid') }}: {{ text(control.valid ? 'true' : 'false') }}</p>
					<p>{{ text('Touched') }}: {{ text(control.touched ? 'true' : 'false') }}</p>
					<p>{{ text('Disabled') }}: {{ text(control.disabled ? 'true' : 'false') }}</p>
				</div>
			}
		</div>
	`,
	styles: `
		:host {
			display: block;
			width: 100%;
			max-width: 32rem;
		}
	`
})
class InputStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('input');
	public readonly id = input('');
	public readonly label = input('Username');
	public readonly type = input('text');
	public readonly placeholder = input('');
	public readonly icon = input<IconDefinition>(IconDefinition.NONE);
	public readonly isDynamic = input(true);
	public readonly darkText = input(false);
	public readonly disabled = input(false);
	public readonly step = input(1);
	public readonly min = input<number | null>(null);
	public readonly max = input<number | null>(null);

	public readonly initialValue = input<string | number>('');
	public readonly formDisabled = input(false);
	public readonly showFormState = input(false);
	public readonly required = input(false);
	public readonly minLength = input(0);

	public readonly valueChange = output<string>();

	protected readonly control = new FormControl<string | number>('', {
		nonNullable: true
	});

	constructor() {
		let previous: string | number | undefined;
		effect(() => {
			const value = this.initialValue();
			const localized = typeof value === 'string' ? this.text(value) : value;
			if (this.control.dirty && value === previous) return;
			previous = value;
			this.control.markAsPristine();
			this.control.setValue(localized, {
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
			const validators = [
				...(this.required() ? [Validators.required] : []),
				...(this.type() === 'email' ? [Validators.email] : []),
				...(this.minLength() > 0 ? [Validators.minLength(this.minLength())] : [])
			];

			this.control.setValidators(validators);
			this.control.updateValueAndValidity({
				emitEvent: false
			});
		});
	}
}

const meta: Meta<InputStoryHostComponent> = {
	title: 'Shared UI/Forms/Input',
	component: InputStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { InputComponent } from '@application-platform/shared-ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

## Reactive Forms

\`\`\`typescript
protected readonly usernameControl = new FormControl('', {
  nonNullable: true,
  validators: [Validators.required, Validators.minLength(3)]
});
\`\`\`

Import FormControl, ReactiveFormsModule and Validators from @angular/forms and add ReactiveFormsModule to the consuming component imports.

## Numeric input

\`\`\`html
<theme-input id="quantity" label="Quantity" type="number"
  [min]="0" [max]="100" [step]="1"
  [formControl]="quantityControl" />
\`\`\`

Use a string FormControl for numeric input: user edits emit strings even with type="number". Convert and validate before using numeric application data. Native min, max and step do not replace Angular validators.

## Form state and accessibility

Initialize and reset through the FormControl. Use disable() and enable() for form-level disabled state. The disabled input alone does not disable the FormControl. Prefer the form value over the optional valueChange event.

The component automatically generates a unique, stable ID and associates the label with the native input. Provide an explicit ID when an external reference is required. Explicit IDs must be unique within the document.

Provide a meaningful translated label and accessible validation feedback. Placeholder text is not a label.

The initialValue, formDisabled, required, minLength and showFormState controls are Storybook-only.
				`
			},
			source: {
				language: 'html',
				code: `<theme-input label="Username"
	[formControl]="usernameControl" />`
			}
		}
	},
	args: {
		id: '',
		label: 'Username',
		type: 'text',
		placeholder: '',
		icon: IconDefinition.NONE,
		isDynamic: true,
		darkText: false,
		disabled: false,
		step: 1,
		min: null,
		max: null,
		initialValue: '',
		formDisabled: false,
		showFormState: false,
		required: false,
		minLength: 0,
		valueChange: fn()
	},
	argTypes: {
		id: {
			control: 'text',
			description:
				'Optional control ID. A unique, stable ID is generated when the value is omitted, empty or contains only whitespace.'
		},
		label: {
			control: 'text',
			description: 'Visible and accessible input label.'
		},
		type: {
			control: 'select',
			options: ['text', 'email', 'password', 'number', 'search', 'tel', 'url'],
			description: 'Native HTML input type.'
		},
		placeholder: {
			control: 'text',
			description: 'Placeholder displayed when the input is empty.'
		},
		icon: {
			control: 'select',
			options: Object.values(IconDefinition),
			description: 'Optional leading SVG icon.'
		},
		isDynamic: {
			control: 'boolean',
			description: 'Enables the dynamic floating label behavior.'
		},
		darkText: {
			control: 'boolean',
			description: 'Uses dark input text for light backgrounds.'
		},
		disabled: {
			control: 'boolean',
			description: 'Disables the input through its component API.'
		},
		step: {
			control: 'number',
			if: { arg: 'type', eq: 'number' },
			description: 'Step size of numeric inputs.'
		},
		min: {
			control: 'number',
			if: { arg: 'type', eq: 'number' },
			description: 'Minimum native numeric input value.'
		},
		max: {
			control: 'number',
			if: { arg: 'type', eq: 'number' },
			description: 'Maximum native numeric input value.'
		},
		valueChange: {
			action: 'valueChange',
			description: 'Emits the current input value as a string.'
		},
		initialValue: {
			control: 'text',
			description: 'Initial value supplied through the FormControl.',
			table: { category: 'Reactive Forms (Story Host)' }
		},
		formDisabled: {
			control: 'boolean',
			description: 'Disables the associated FormControl.',
			table: { category: 'Reactive Forms (Story Host)' }
		},
		required: {
			control: 'boolean',
			description: 'Applies Validators.required to the FormControl.',
			table: { category: 'Reactive Forms (Story Host)' }
		},
		minLength: {
			control: {
				type: 'number',
				min: 0,
				step: 1
			},
			description: 'Applies Validators.minLength to the FormControl.',
			table: { category: 'Reactive Forms (Story Host)' }
		},
		showFormState: {
			control: 'boolean',
			description: 'Displays the current Angular form state.',
			table: { category: 'Reactive Forms (Story Host)' }
		}
	}
};

export default meta;

type Story = StoryObj<InputStoryHostComponent>;

export const Playground: Story = {
	args: {
		showFormState: true
	}
};

export const TextInput: Story = {
	args: {
		label: 'Username',
		placeholder: 'Enter your username'
	}
};

export const EmailInput: Story = {
	args: {
		label: 'Email Address',
		type: 'email',
		placeholder: 'your.email@example.com',
		required: true,
		showFormState: true
	}
};

export const PasswordInput: Story = {
	args: {
		label: 'Password',
		type: 'password',
		placeholder: 'Enter password (min 8 characters)',
		required: true,
		minLength: 8
	}
};

export const NumberInput: Story = {
	args: {
		label: 'Quantity',
		type: 'number',
		initialValue: 5,
		min: 0,
		max: 100,
		step: 5,
		showFormState: true
	}
};

export const WithIcon: Story = {
	args: {
		label: 'Search',
		placeholder: 'Search...',
		icon: IconDefinition.SEARCH
	}
};

export const StaticLabel: Story = {
	args: {
		label: 'Username',
		isDynamic: false,
		placeholder: 'Enter your username'
	}
};

export const StaticLabelWithValue: Story = {
	args: {
		isDynamic: false,
		initialValue: 'John Doe'
	}
};

export const StaticLabelWithIcon: Story = {
	args: {
		isDynamic: false,
		label: 'Search',
		placeholder: 'Search...',
		icon: IconDefinition.SEARCH
	}
};

export const Prefilled: Story = {
	args: {
		label: 'Username',
		initialValue: 'John Doe'
	}
};

export const Disabled: Story = {
	args: {
		label: 'Disabled Field',
		initialValue: 'Disabled input',
		disabled: true
	}
};

export const FormDisabled: Story = {
	args: {
		label: 'Disabled Field',
		initialValue: 'Disabled by Angular Forms',
		formDisabled: true,
		showFormState: true
	},
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		const input = canvas.getByRole('textbox', {
			name: local('Disabled Field', 'Deaktiviertes Feld')
		});

		await expect(input).toBeDisabled();

		await userEvent.tab();

		await expect(input).not.toHaveFocus();
	}
};

export const ReactiveForms: Story = {
	args: {
		label: 'Email Address',
		type: 'email',
		required: true,
		showFormState: true
	},
	play: async ({ canvas, userEvent, args, step, globals }) => {
		const local = expectedText(globals);
		const input = canvas.getByRole('textbox', {
			name: local('Email Address', 'E-Mail-Adresse')
		});

		await step('Verify the initial form state', async () => {
			await expect(input).toHaveValue('');
			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();
			await expect(canvas.getByText(local('Touched: false', 'Berührt: nein'))).toBeVisible();
		});

		await step('Focus the input using the keyboard', async () => {
			await userEvent.tab();

			await expect(input).toHaveFocus();
		});

		await step('Enter an invalid email address', async () => {
			await userEvent.type(input, 'invalid');

			await expect(canvas.getByText(local('Value: invalid', 'Wert: invalid'))).toBeVisible();
			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();
		});

		await step('Enter a valid email address', async () => {
			await userEvent.clear(input);
			await userEvent.type(input, 'user@example.com');

			await expect(input).toHaveValue('user@example.com');
			await expect(canvas.getByText(local('Value: user@example.com', 'Wert: user@example.com'))).toBeVisible();
			await expect(canvas.getByText(local('Valid: true', 'Gültig: ja'))).toBeVisible();

			await expect(args.valueChange).toHaveBeenLastCalledWith('user@example.com');
		});

		await step('Mark the form control as touched on blur', async () => {
			await userEvent.tab();

			await expect(input).not.toHaveFocus();
			await expect(canvas.getByText(local('Touched: true', 'Berührt: ja'))).toBeVisible();
		});
	}
};
