/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input, output } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { storyText } from '../../../story-text';

import { CheckboxComponent } from './checkbox.component';

/**
 * Storybook host demonstrating the standalone checkbox.
 */
@Component({
	selector: 'theme-checkbox-story-host',
	imports: [CheckboxComponent],
	template: `
		<theme-checkbox
			[id]="id()"
			[value]="value()"
			[label]="text(label())"
			[checked]="checked()"
			[disabled]="disabled()"
			[indeterminate]="indeterminate()"
			[invalid]="invalid()"
			(checkedChange)="checkedChange.emit($event)"
			(blurred)="blurred.emit()"
		/>
	`,
	styles: `
		:host {
			display: block;
			max-inline-size: 24rem;
		}
	`
})
class CheckboxStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('checkbox');

	public readonly id = input('');
	public readonly value = input('on');
	public readonly label = input('Subscribe to newsletter');
	public readonly checked = input(false);
	public readonly disabled = input(false);
	public readonly indeterminate = input(false);
	public readonly invalid = input(false);

	public readonly checkedChange = output<boolean>();
	public readonly blurred = output<void>();
}

const meta: Meta<CheckboxStoryHostComponent> = {
	title: 'Shared UI/Forms/Checkbox',
	component: CheckboxStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
A native checkbox for selecting or clearing a single boolean option.
It supports standalone usage, Angular Reactive Forms and an
indeterminate state.

Use CheckboxGroupComponent when multiple options share a common
selection model.

## Import

\`\`\`typescript
import { CheckboxComponent } from '@application-platform/shared-ui-theme';
\`\`\`

Add CheckboxComponent to the imports of your Angular component.

## Basic usage

\`\`\`html
<theme-checkbox
  label="Subscribe to newsletter"
  [(checked)]="newsletter" />
\`\`\`

The checked input represents the boolean selection state.
The value input sets the native HTML input value and defaults to "on".

## Reactive Forms

Import ReactiveFormsModule from @angular/forms and add it to the
imports of the consuming component.

\`\`\`typescript
import { FormControl, Validators } from '@angular/forms';

protected readonly termsControl = new FormControl(false, {
  nonNullable: true,
  validators: [Validators.requiredTrue]
});
\`\`\`

\`\`\`html
<theme-checkbox
  label="Accept the terms and conditions"
  [formControl]="termsControl"
  [invalid]="termsControl.invalid && termsControl.touched" />
\`\`\`

When using Angular forms, manage the checked state through the
FormControl. Writing null or undefined clears the checkbox.

Use Validators.requiredTrue when a checkbox must be selected.

## Indeterminate state

\`\`\`html
<theme-checkbox
  label="Select all"
  [checked]="allSelected"
  [indeterminate]="partiallySelected" />
\`\`\`

The indeterminate state represents a partial selection and is
independent of the boolean form value.

User interaction clears the indeterminate state.

## Disabled and invalid states

The checkbox is disabled when either the disabled input or the
associated FormControl is disabled.

The invalid input controls the visual error state and aria-invalid.
Validation rules and error messages belong to the consuming form.

## Events

- checkedChange emits the new boolean value after user interaction.
- blurred emits when the native checkbox loses focus.
- Programmatic form updates do not emit checkedChange.

## Accessibility

- Uses a native checkbox input with an associated label.
- Generates a unique control ID when no explicit ID is provided.
- Supports keyboard navigation with Tab and activation with Space.
- Exposes the native indeterminate state to assistive technologies.
- Respects the user's reduced-motion preference.

Provide a meaningful, translated label for every checkbox.
				`
			},
			source: {
				language: 'html',
				code: `<theme-checkbox
	label="Subscribe to newsletter"
	[(checked)]="newsletter"
/>`
			}
		}
	},
	args: {
		id: '',
		value: 'on',
		label: 'Subscribe to newsletter',
		checked: false,
		disabled: false,
		indeterminate: false,
		invalid: false,
		checkedChange: fn(),
		blurred: fn()
	},
	argTypes: {
		id: {
			control: 'text',
			description: 'Native control ID. A unique ID is generated when omitted.'
		},
		value: {
			control: 'text',
			description: 'Native HTML input value. The Angular form value remains boolean.'
		},
		label: {
			control: 'text',
			description: 'Visible and accessible checkbox label.'
		},
		checked: {
			control: 'boolean',
			description: 'Current selection state. Supports two-way binding.'
		},
		disabled: {
			control: 'boolean',
			description: 'Prevents user interaction when enabled.'
		},
		indeterminate: {
			control: 'boolean',
			description: 'Displays a partial selection independently of the checked state.'
		},
		invalid: {
			control: 'boolean',
			description: 'Displays the invalid state and sets aria-invalid.'
		},
		checkedChange: {
			action: 'checkedChange',
			description: 'Emits the new boolean selection state after user interaction.',
			table: {
				category: 'Outputs',
				type: {
					summary: 'boolean'
				}
			}
		},
		blurred: {
			action: 'blurred',
			description: 'Emits when the native checkbox loses focus.',
			table: {
				category: 'Outputs',
				type: {
					summary: 'void'
				}
			}
		}
	}
};

export default meta;

type Story = StoryObj<CheckboxStoryHostComponent>;

export const Playground: Story = {};

export const Checked: Story = {
	args: {
		checked: true
	},
	parameters: {
		docs: {
			source: {
				code: `<theme-checkbox
	label="Subscribe to newsletter"
	[checked]="true"
/>`
			}
		}
	}
};

export const Indeterminate: Story = {
	args: {
		indeterminate: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Represents a partial selection, typically used by a parent checkbox.'
			},
			source: {
				code: `<theme-checkbox
	label="Select all"
	[indeterminate]="true"
/>`
			}
		}
	}
};

export const Disabled: Story = {
	args: {
		disabled: true
	},
	parameters: {
		docs: {
			source: {
				code: `<theme-checkbox
	label="Subscribe to newsletter"
	[disabled]="true"
/>`
			}
		}
	}
};

export const DisabledChecked: Story = {
	args: {
		checked: true,
		disabled: true
	},
	parameters: {
		docs: {
			source: {
				code: `<theme-checkbox
	label="Subscribe to newsletter"
	[checked]="true"
	[disabled]="true"
/>`
			}
		}
	}
};

export const Invalid: Story = {
	args: {
		invalid: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates the visual invalid state without an attached validator.'
			},
			source: {
				code: `<theme-checkbox
	label="Accept the terms and conditions"
	[invalid]="true"
/>`
			}
		}
	}
};

export const KeyboardInteraction: Story = {
	play: async ({ canvas, userEvent, args }) => {
		const checkbox = canvas.getByRole('checkbox');

		await expect(checkbox).not.toBeChecked();

		await userEvent.tab();

		await expect(checkbox).toHaveFocus();

		await userEvent.keyboard(' ');

		await expect(checkbox).toBeChecked();
		await expect(args.checkedChange).toHaveBeenLastCalledWith(true);

		await userEvent.keyboard(' ');

		await expect(checkbox).not.toBeChecked();
		await expect(args.checkedChange).toHaveBeenLastCalledWith(false);
	}
};
