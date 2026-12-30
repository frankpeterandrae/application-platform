/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { JsonPipe } from '@angular/common';
import { Component, computed, effect, input } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { SelectComponent, type SelectOption, type SelectValue } from './select.component';

const countryOptions: SelectOption<string>[] = [
	{
		label: 'Germany',
		value: 'de'
	},
	{
		label: 'United States',
		value: 'us'
	},
	{
		label: 'United Kingdom',
		value: 'uk'
	},
	{
		label: 'France',
		value: 'fr'
	},
	{
		label: 'Spain',
		value: 'es'
	}
];

/**
 * Storybook host demonstrating single and multiple
 * selection with Angular Reactive Forms.
 */
@Component({
	selector: 'theme-select-story-host',
	imports: [SelectComponent, ReactiveFormsModule, JsonPipe],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			<theme-select
				[id]="id()"
				[label]="text(label())"
				[options]="localizedOptions()"
				[emptySelection]="emptySelection()"
				[multiple]="multiple()"
				[isDynamic]="isDynamic()"
				[darkText]="darkText()"
				[formControl]="control"
			/>

			@if (showFormState()) {
				<div class="fpa-small">
					<p>{{ text('Value') }}: {{ control.value | json }}</p>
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
class SelectStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('select');
	public readonly id = input('');
	public readonly label = input('Select Country');
	public readonly options = input<SelectOption<string>[]>([]);

	public readonly emptySelection = input(true);
	public readonly multiple = input(false);
	public readonly isDynamic = input(true);
	public readonly darkText = input(false);

	public readonly initialValue = input<SelectValue<string>>(undefined);

	public readonly formDisabled = input(false);
	public readonly required = input(false);
	public readonly showFormState = input(false);

	protected readonly control = new FormControl<SelectValue<string>>(undefined, {
		nonNullable: true
	});

	/** @ignore */
	protected readonly localizedOptions = computed(() => this.options().map((option) => ({ ...option, label: this.text(option.label) })));
	constructor() {
		effect(() => {
			const value = this.initialValue();

			let normalizedValue: SelectValue<string>;

			if (this.multiple()) {
				normalizedValue = Array.isArray(value) ? [...value] : [];
			} else {
				normalizedValue = Array.isArray(value) ? value[0] : value;
			}

			this.control.setValue(normalizedValue, {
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

const meta: Meta<SelectStoryHostComponent> = {
	title: 'Shared UI/Forms/Select',
	component: SelectStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { SelectComponent, type SelectOption, type SelectValue } from '@application-platform/shared-ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

## Reactive Forms

\`\`\`typescript
protected readonly options: SelectOption<string>[] = [
  { label: 'Red', value: 'red' },
  { label: 'Blue', value: 'blue' }
];
protected readonly colorControl = new FormControl<string | undefined>(
  'red', { nonNullable: true }
);
protected readonly colorsControl = new FormControl<string[]>(
  ['red'], { nonNullable: true }
);
\`\`\`

Import FormControl and ReactiveFormsModule from @angular/forms and add ReactiveFormsModule to the consuming component imports.

\`\`\`html
<theme-select label="Colors" [options]="options"
  [multiple]="true" [formControl]="colorsControl" />
\`\`\`

Single selection returns T or undefined; multiple selection returns T[]. Set emptySelection to false to remove the empty single-selection option; configure required validation separately. Object values are compared by reference identity. Prefer stable primitive identifiers.

## Accessibility and form state

The component automatically generates a unique, stable ID and associates the label with the combobox trigger. Listbox and option IDs are derived from the control ID. Provide an explicit ID when an external reference is required. Explicit IDs must be unique within the document.

Use meaningful translated labels and the built-in keyboard navigation. The options use CDK Overlay. Disable via the FormControl. Form-related story controls are not component inputs.				`
			},
			source: {
				language: 'html',
				code: `<theme-select label="Color" [options]="options"
	[formControl]="colorControl" />`
			}
		}
	},
	args: {
		id: '',
		label: 'Select Country',
		options: countryOptions,
		emptySelection: true,
		multiple: false,
		isDynamic: true,
		darkText: false,
		initialValue: undefined,
		formDisabled: false,
		required: false,
		showFormState: false
	},
	argTypes: {
		id: {
			control: 'text',
			description:
				'Optional control ID. A unique, stable ID is generated when the value is omitted, empty or contains only whitespace.'
		},
		label: {
			control: 'text',
			description: 'Visible and accessible select label.'
		},
		options: {
			control: 'object',
			description: 'Available selection options.',
			table: {
				type: {
					summary: 'SelectOption<T>[]',
					detail: `interface SelectOption<T> {
	label: string;
	value: T;
}`
				}
			}
		},
		emptySelection: {
			control: 'boolean',
			if: {
				arg: 'multiple',
				truthy: false
			},
			description: 'Allows clearing the current single selection.'
		},
		multiple: {
			control: 'boolean',
			description: 'Allows selecting multiple options without closing the list.'
		},
		isDynamic: {
			control: 'boolean',
			description: 'Enables the dynamic floating label behavior.'
		},
		darkText: {
			control: 'boolean',
			description: 'Uses dark text for light backgrounds.'
		},
		initialValue: {
			control: 'object',
			description: 'Initial value supplied through the FormControl.',
			table: {
				category: 'Reactive Forms (Story Host)',
				type: {
					summary: 'string | string[] | undefined'
				}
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
			description: 'Requires at least one selected value.',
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

type Story = StoryObj<SelectStoryHostComponent>;

export const Playground: Story = {
	args: {
		showFormState: true
	}
};

export const SingleSelection: Story = {
	args: {
		showFormState: true
	}
};

export const Preselected: Story = {
	args: {
		initialValue: 'de'
	}
};

export const MultipleSelection: Story = {
	args: {
		multiple: true,
		emptySelection: false,
		initialValue: [],
		showFormState: true
	},
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-select
	label="Colors"
	[options]="options"
	[multiple]="true"
	[formControl]="colorsControl"
/>`
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const trigger = canvas.getByRole('combobox', {
			name: local('Select Country', 'Land auswählen')
		});

		const document = within(canvasElement.ownerDocument.body);

		await userEvent.click(trigger);

		const listbox = await document.findByRole('listbox');
		const options = within(listbox);

		const germany = options.getByRole('option', {
			name: local('Germany', 'Deutschland')
		});

		const france = options.getByRole('option', {
			name: local('France', 'Frankreich')
		});

		await step('Verify multiple selection semantics', async () => {
			await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
		});

		await step('Select two countries', async () => {
			await userEvent.click(germany);
			await userEvent.click(france);

			await expect(germany).toHaveAttribute('aria-selected', 'true');

			await expect(france).toHaveAttribute('aria-selected', 'true');

			await expect(trigger).toHaveTextContent(local('Germany, France', 'Deutschland, Frankreich'));

			await expect(trigger).toHaveAttribute('aria-expanded', 'true');

			await expect(canvas.getByText(local('Value: [ "de", "fr" ]', 'Wert: [ "de", "fr" ]'))).toBeVisible();
		});

		await step('Remove one selected country', async () => {
			await userEvent.click(germany);

			await expect(germany).toHaveAttribute('aria-selected', 'false');

			await expect(trigger).toHaveTextContent(local('France', 'Frankreich'));

			await expect(canvas.getByText(local('Value: [ "fr" ]', 'Wert: [ "fr" ]'))).toBeVisible();
		});

		await step('Close the option list', async () => {
			await userEvent.keyboard('{Escape}');

			await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});
	}
};

export const MultiplePreselected: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-select label="Colors" [options]="options"
	[multiple]="true" [formControl]="colorsControl" />`
			}
		}
	},
	args: {
		multiple: true,
		emptySelection: false,
		initialValue: ['de', 'fr', 'es']
	}
};

export const WithoutEmptySelection: Story = {
	args: {
		emptySelection: false,
		initialValue: 'de'
	}
};

export const StaticLabel: Story = {
	args: {
		isDynamic: false
	}
};

export const StaticLabelWithValue: Story = {
	args: {
		isDynamic: false,
		initialValue: 'de'
	}
};

export const Disabled: Story = {
	args: {
		initialValue: 'de',
		formDisabled: true,
		showFormState: true
	}
};

export const MultipleDisabled: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-select label="Colors" [options]="options"
	[multiple]="true" [formControl]="colorsControl" />`
			}
		}
	},
	args: {
		multiple: true,
		initialValue: ['de', 'fr'],
		formDisabled: true
	}
};

export const LongOptions: Story = {
	args: {
		label: 'Select an option',
		emptySelection: false,
		options: Array.from({ length: 50 }, (_, index) => ({
			label: `Option ${index + 1}`,
			value: `option-${index + 1}`
		}))
	}
};

export const KeyboardNavigation: Story = {
	args: {
		emptySelection: false,
		showFormState: true
	},
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const trigger = canvas.getByRole('combobox', {
			name: local('Select Country', 'Land auswählen')
		});

		const document = within(canvasElement.ownerDocument.body);

		await step('Focus the select using the keyboard', async () => {
			await userEvent.tab();

			await expect(trigger).toHaveFocus();
		});

		await step('Open the select using ArrowDown', async () => {
			await userEvent.keyboard('{ArrowDown}');

			await expect(trigger).toHaveAttribute('aria-expanded', 'true');

			await expect(trigger).toHaveFocus();
		});

		const listbox = await document.findByRole('listbox');

		const options = within(listbox);

		await step('Navigate to the last option', async () => {
			await userEvent.keyboard('{End}');

			const spain = options.getByRole('option', {
				name: local('Spain', 'Spanien')
			});

			await expect(trigger).toHaveAttribute('aria-activedescendant', spain.id);
		});

		await step('Navigate to the first option', async () => {
			await userEvent.keyboard('{Home}');

			const germany = options.getByRole('option', {
				name: local('Germany', 'Deutschland')
			});

			await expect(trigger).toHaveAttribute('aria-activedescendant', germany.id);
		});

		await step('Select the next option', async () => {
			await userEvent.keyboard('{ArrowDown}');

			const unitedStates = options.getByRole('option', {
				name: local('United States', 'Vereinigte Staaten')
			});

			await expect(trigger).toHaveAttribute('aria-activedescendant', unitedStates.id);

			await userEvent.keyboard('{Enter}');

			await expect(trigger).toHaveTextContent(local('United States', 'Vereinigte Staaten'));

			await expect(trigger).toHaveAttribute('aria-expanded', 'false');

			await expect(trigger).toHaveFocus();
		});

		await step('Close without changing the selection', async () => {
			await userEvent.keyboard('{ArrowDown}');
			await userEvent.keyboard('{Escape}');

			await expect(trigger).toHaveAttribute('aria-expanded', 'false');

			await expect(trigger).toHaveTextContent(local('United States', 'Vereinigte Staaten'));
		});

		await step('Leave the select using Tab', async () => {
			await userEvent.tab();

			await expect(trigger).not.toHaveFocus();

			await expect(canvas.getByText(local('Touched: true', 'Berührt: ja'))).toBeVisible();
		});
	}
};

export const ReactiveForms: Story = {
	args: {
		required: true,
		showFormState: true,
		emptySelection: true
	},
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const trigger = canvas.getByRole('combobox', {
			name: local('Select Country', 'Land auswählen')
		});

		const document = within(canvasElement.ownerDocument.body);

		await step('Verify the initial invalid state', async () => {
			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();
		});

		await step('Select a country', async () => {
			await userEvent.click(trigger);

			const listbox = await document.findByRole('listbox');

			await userEvent.click(
				within(listbox).getByRole('option', {
					name: local('Germany', 'Deutschland')
				})
			);

			await expect(trigger).toHaveTextContent(local('Germany', 'Deutschland'));

			await expect(canvas.getByText(local('Value: "de"', 'Wert: "de"'))).toBeVisible();

			await expect(canvas.getByText(local('Valid: true', 'Gültig: ja'))).toBeVisible();
		});

		await step('Clear the current selection', async () => {
			await userEvent.click(trigger);
			await userEvent.keyboard('{Home}');
			await userEvent.keyboard('{Enter}');

			await expect(canvas.getByText(local('Valid: false', 'Gültig: nein'))).toBeVisible();

			await expect(trigger).not.toHaveTextContent(local('Germany', 'Deutschland'));

			await expect(trigger).toHaveAttribute('aria-expanded', 'false');
		});
	}
};
