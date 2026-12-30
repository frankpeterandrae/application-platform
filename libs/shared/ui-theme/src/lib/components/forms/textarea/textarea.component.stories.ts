/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, effect, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { TextareaComponent } from './textarea.component';

/**
 * Storybook host demonstrating the textarea component
 * and its integration with Angular Reactive Forms.
 */
@Component({
	selector: 'theme-textarea-story-host',
	imports: [TextareaComponent, ReactiveFormsModule],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			<theme-textarea
				[id]="id()"
				[label]="text(label())"
				[placeholder]="text(placeholder())"
				[isDynamic]="isDynamic()"
				[darkText]="darkText()"
				[disabled]="disabled()"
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
class TextareaStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('textarea');
	public readonly id = input('');
	public readonly label = input('Comments');
	public readonly placeholder = input('');
	public readonly isDynamic = input(true);
	public readonly darkText = input(false);
	public readonly disabled = input(false);

	public readonly initialValue = input('');
	public readonly formDisabled = input(false);
	public readonly showFormState = input(false);
	public readonly required = input(false);
	public readonly minLength = input(0);

	public readonly valueChange = output<string>();

	protected readonly control = new FormControl('', {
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
				...(this.minLength() > 0 ? [Validators.minLength(this.minLength())] : [])
			];

			this.control.setValidators(validators);
			this.control.updateValueAndValidity({
				emitEvent: false
			});
		});
	}
}

const meta: Meta<TextareaStoryHostComponent> = {
	title: 'Shared UI/Forms/Textarea',
	component: TextareaStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { TextareaComponent } from '@application-platform/shared-ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

## Reactive Forms

\`\`\`typescript
protected readonly commentsControl = new FormControl('', {
  nonNullable: true,
  validators: [Validators.required, Validators.minLength(10)]
});
\`\`\`

Import FormControl, ReactiveFormsModule and Validators from @angular/forms; add ReactiveFormsModule to the consuming component imports.

Use setValue(), reset(), disable() and enable() on the FormControl. The valueChange output reports user edits; prefer the FormControl as the source of truth. Set isDynamic to false for a static label.

## Accessibility

The component automatically generates a unique, stable ID and associates the label with the native textarea. Provide an explicit ID when an external reference is required. Explicit IDs must be unique within the document.

Provide a meaningful translated label. Do not substitute a placeholder for a label. Provide accessible validation feedback in the consuming form.

The initialValue, formDisabled, required, minLength and showFormState controls are Storybook-only.
				`
			},
			source: {
				language: 'html',
				code: `<theme-textarea label="Comments"
	[formControl]="commentsControl" />`
			}
		}
	},
	args: {
		id: '',
		label: 'Comments',
		placeholder: '',
		isDynamic: true,
		darkText: false,
		disabled: false,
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
			description: 'Visible and accessible textarea label.'
		},
		placeholder: {
			control: 'text',
			description: 'Placeholder displayed when the textarea is empty.'
		},
		isDynamic: {
			control: 'boolean',
			description: 'Enables the dynamic floating label behavior.'
		},
		darkText: {
			control: 'boolean',
			description: 'Uses dark text for light backgrounds.'
		},
		disabled: {
			control: 'boolean',
			description: 'Disables the textarea through its component API.'
		},
		valueChange: {
			action: 'valueChange',
			description: 'Emits the current multiline text value.'
		},
		initialValue: {
			control: 'text',
			description: 'Initial value supplied through the FormControl.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		formDisabled: {
			control: 'boolean',
			description: 'Disables the associated FormControl.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		required: {
			control: 'boolean',
			description: 'Applies Validators.required to the FormControl.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		minLength: {
			control: {
				type: 'number',
				min: 0,
				step: 1
			},
			description: 'Applies Validators.minLength to the FormControl.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		},
		showFormState: {
			control: 'boolean',
			description: 'Displays the current Angular form state.',
			table: {
				category: 'Reactive Forms (Story Host)'
			}
		}
	}
};

export default meta;

type Story = StoryObj<TextareaStoryHostComponent>;

export const Playground: Story = {
	args: {
		showFormState: true
	}
};

export const Basic: Story = {
	args: {
		label: 'Comments',
		placeholder: 'Enter your comments...'
	}
};

export const Description: Story = {
	args: {
		label: 'Description',
		placeholder: 'Describe your project...',
		initialValue: 'This is the first line.\n' + 'This is the second line.\n' + 'This is the third line.'
	}
};

export const StaticLabel: Story = {
	args: {
		isDynamic: false,
		placeholder: 'Enter your comments...'
	}
};

export const StaticLabelWithValue: Story = {
	args: {
		isDynamic: false,
		initialValue: 'This textarea uses a static label.'
	}
};

export const Disabled: Story = {
	args: {
		label: 'Disabled Field',
		initialValue: 'This textarea is disabled.',
		disabled: true
	}
};

export const FormDisabled: Story = {
	args: {
		label: 'Disabled Field',
		initialValue: 'Disabled by Angular Forms.',
		formDisabled: true,
		showFormState: true
	},
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);
		const textarea = canvas.getByRole('textbox', {
			name: local('Disabled Field', 'Deaktiviertes Feld')
		});

		await expect(textarea).toBeDisabled();

		await userEvent.tab();

		await expect(textarea).not.toHaveFocus();
	}
};

export const ReactiveForms: Story = {
	args: {
		label: 'Comments',
		placeholder: 'Enter at least 10 characters...',
		required: true,
		minLength: 10,
		showFormState: true
	},
	play: async ({ canvas, userEvent, args, step, globals }) => {
		const local = expectedText(globals);
		const textarea = canvas.getByRole('textbox', {
			name: local('Comments', 'Kommentare')
		});

		await step('Verify the initial form state', async () => {
			await expect(textarea).toHaveValue('');
			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();
			await expect(canvas.getByText(local('Touched: false', 'Berührt: nein'))).toBeVisible();
		});

		await step('Focus the textarea using the keyboard', async () => {
			await userEvent.tab();

			await expect(textarea).toHaveFocus();
		});

		await step('Enter a value below the minimum length', async () => {
			await userEvent.type(textarea, 'Short');

			await expect(canvas.getByText(local('Value: Short', 'Wert: Short'))).toBeVisible();
			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();
		});

		await step('Enter a valid multiline value', async () => {
			const value = 'First line\nSecond line';

			await userEvent.clear(textarea);
			await userEvent.type(textarea, value);

			await expect(textarea).toHaveValue(value);
			await expect(canvas.getByText(local('Valid: true', 'Gültig: ja'))).toBeVisible();

			await expect(args.valueChange).toHaveBeenLastCalledWith(value);
		});

		await step('Mark the form control as touched on blur', async () => {
			await userEvent.tab();

			await expect(textarea).not.toHaveFocus();
			await expect(canvas.getByText(local('Touched: true', 'Berührt: ja'))).toBeVisible();
		});
	}
};
