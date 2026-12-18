/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { JsonPipe } from '@angular/common';
import { Component, computed, effect, input, output, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { IconDefinition } from '../../../enums';
import { expectedText, storyText } from '../../../story-text';

import { DropdownSelectComponent, type DropdownOption } from './dropdown-select.component';

interface Person {
	id: number;
	name: string;
}

type StoryValue = string | Person;

const defaultOptions: ReadonlyArray<DropdownOption<StoryValue>> = [
	{
		value: 'a',
		label: 'Alpha'
	},
	{
		value: 'b',
		label: 'Bravo'
	},
	{
		value: 'c',
		label: 'Charlie'
	}
];

const personOptions: ReadonlyArray<DropdownOption<StoryValue>> = [
	{
		value: { id: 1, name: 'Alice' },
		label: 'Alice'
	},
	{
		value: { id: 2, name: 'Bob' },
		label: 'Bob'
	},
	{
		value: { id: 3, name: 'Charlie' },
		label: 'Charlie'
	},
	{
		value: { id: 4, name: 'Diana' },
		label: 'Diana',
		disabled: true
	}
];

const iconOptions: ReadonlyArray<DropdownOption<StoryValue>> = [
	{
		value: 'home',
		label: 'Home',
		icon: IconDefinition.HOUSE
	},
	{
		value: 'search',
		label: 'Search',
		icon: IconDefinition.SEARCH
	},
	{
		value: 'brush',
		label: 'Brush',
		icon: IconDefinition.BRUSH
	},
	{
		value: 'close',
		label: 'Close',
		icon: IconDefinition.CLOSE
	}
];

/**
 * Storybook host demonstrating dropdown selection
 * with primitive and object values.
 */
@Component({
	selector: 'theme-dropdown-select-story-host',
	imports: [DropdownSelectComponent, JsonPipe],
	template: `
		<div class="story-container" [class.story-container-alignment]="edgeAlignment()">
			<theme-dropdown-select
				[options]="localizedOptions()"
				[placeholder]="text(placeholder())"
				[ariaLabel]="text(ariaLabel())"
				[disabled]="disabled()"
				[selected]="selected()"
				(selectedChange)="onSelectedChange($event)"
				(selectionChange)="selectionChange.emit($event)"
			/>

			@if (showSelection()) {
				<div class="fpa-small fpa-mt-1">
					<p>{{ text('Selected') }}: {{ text(selectedLabel()) }}</p>
					<pre>{{ selected() | json }}</pre>
				</div>
			}
		</div>
	`,
	styles: `
		:host {
			display: block;
			width: 100%;
		}

		.story-container {
			min-height: 16rem;
		}

		.story-container-alignment {
			display: flex;
			justify-content: flex-end;
			align-items: flex-end;
			min-height: 85vh;
		}
	`
})
class DropdownSelectStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('dropdown');
	public readonly options = input<ReadonlyArray<DropdownOption<StoryValue>>>([]);

	public readonly placeholder = input('Select an option');
	public readonly ariaLabel = input('Available options');
	public readonly disabled = input(false);

	public readonly initialValue = input<StoryValue | null>(null);
	public readonly showSelection = input(true);
	public readonly edgeAlignment = input(false);

	public readonly selectedChange = output<StoryValue | null>();
	public readonly selectionChange = output<StoryValue | null>();

	protected readonly selected = signal<StoryValue | null>(null);

	protected readonly selectedLabel = computed(() => {
		const selected = this.selected();

		if (selected === null) {
			return 'None';
		}

		return this.options().find((option) => Object.is(option.value, selected))?.label ?? 'None';
	});

	/** @ignore */
	protected readonly localizedOptions = computed(() => this.options().map((option) => ({ ...option, label: this.text(option.label) })));
	constructor() {
		effect(() => {
			const initialValue = this.initialValue();

			// Object values must reference an existing option value.
			const matchingOption = this.options().find((option) => {
				if (typeof option.value === 'object' && typeof initialValue === 'object' && initialValue !== null) {
					return option.value.id === initialValue.id;
				}

				return Object.is(option.value, initialValue);
			});

			this.selected.set(matchingOption?.value ?? null);
		});
	}

	protected onSelectedChange(value: StoryValue | null): void {
		this.selected.set(value);
		this.selectedChange.emit(value);
	}
}

const meta: Meta<DropdownSelectStoryHostComponent> = {
	title: 'Shared UI/Forms/Dropdown Select',
	component: DropdownSelectStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { DropdownSelectComponent, IconDefinition, type DropdownOption } from '@application-platform/shared/ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

## Configuration

\`\`\`typescript
protected readonly options: DropdownOption<string>[] = [
  { label: 'Edit', value: 'edit', icon: IconDefinition.BRUSH },
  { label: 'Delete', value: 'delete', icon: IconDefinition.TRASH_CAN }
];
protected readonly selectedValue = signal<string | null>(null);
\`\`\`

Import signal from @angular/core. Options support optional icon and disabled properties. Object values are compared by reference identity.

## Selection

Use [(selected)] to bind the model. Null represents no selection. selectedChange is the model output; selectionChange reports explicit user selection. Set selectedValue programmatically to change or clear selection.

This component does not implement ControlValueAccessor. Use SelectComponent for direct Reactive Forms integration.

## Accessibility

Provide ariaLabel and meaningful translated option labels. Do not rely on icons alone. initialValue, showSelection and edgeAlignment are Storybook-only controls.
				`
			},
			source: {
				language: 'html',
				code: `<theme-dropdown-select [options]="options"
	[(selected)]="selectedValue" ariaLabel="Available options" />`
			}
		}
	},
	args: {
		options: defaultOptions,
		placeholder: 'Select an option',
		ariaLabel: 'Available options',
		disabled: false,
		initialValue: null,
		showSelection: true,
		edgeAlignment: false,
		selectedChange: fn(),
		selectionChange: fn()
	},
	argTypes: {
		options: {
			control: 'object',
			description: 'Available dropdown options.',
			table: {
				type: {
					summary: 'ReadonlyArray<DropdownOption<T>>',
					detail: `interface DropdownOption<T> {
	value: T;
	label: string;
	icon?: IconDefinition;
	disabled?: boolean;
}`
				}
			}
		},
		placeholder: {
			control: 'text',
			description: 'Button label when no option is selected.'
		},
		ariaLabel: {
			control: 'text',
			description: 'Accessible label of the dropdown trigger.'
		},
		disabled: {
			control: 'boolean',
			description: 'Disables the dropdown trigger.'
		},
		initialValue: {
			control: 'object',
			description: 'Initial selected value.',
			table: {
				category: 'Story Host'
			}
		},
		showSelection: {
			control: 'boolean',
			description: 'Displays the current selection.',
			table: {
				category: 'Story Host'
			}
		},
		edgeAlignment: {
			control: 'boolean',
			description: 'Positions the dropdown near the bottom-right viewport edge.',
			table: {
				category: 'Story Host'
			}
		},
		selectedChange: {
			action: 'selectedChange',
			description: 'Emitted by the Angular selected model.'
		},
		selectionChange: {
			action: 'selectionChange',
			description: 'Emitted when an option is explicitly selected.'
		}
	}
};

export default meta;

type Story = StoryObj<DropdownSelectStoryHostComponent>;

export const Playground: Story = {};

export const Basic: Story = {
	play: async ({ canvas, userEvent, args, step, globals }) => {
		const local = expectedText(globals);
		const trigger = canvas.getByRole('button', {
			name: local('Select an option', 'Option auswählen')
		});

		await step('Open the dropdown', async () => {
			await userEvent.click(trigger);

			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Select an option', async () => {
			await userEvent.click(
				canvas.getByRole('button', {
					name: 'Bravo'
				})
			);

			await expect(trigger).toHaveAccessibleName('Bravo');

			await expect(trigger).toHaveAttribute('aria-expanded', 'false');

			await expect(canvas.getByText(local('Selected: Bravo', 'Auswahl: Bravo'))).toBeVisible();

			await expect(args.selectedChange).toHaveBeenLastCalledWith('b');

			await expect(args.selectionChange).toHaveBeenLastCalledWith('b');
		});
	}
};

export const ObjectValues: Story = {
	args: {
		options: personOptions,
		placeholder: 'Select a person',
		ariaLabel: 'Person'
	},
	play: async ({ canvas, userEvent, args, globals }) => {
		const local = expectedText(globals);
		const trigger = canvas.getByRole('button', {
			name: local('Select a person', 'Person auswählen')
		});

		await userEvent.click(trigger);

		await userEvent.click(
			canvas.getByRole('button', {
				name: 'Alice'
			})
		);

		await expect(trigger).toHaveAccessibleName('Alice');

		await expect(canvas.getByText(local('Selected: Alice', 'Auswahl: Alice'))).toBeVisible();

		await expect(args.selectionChange).toHaveBeenLastCalledWith({
			id: 1,
			name: 'Alice'
		});
	}
};

export const WithIcons: Story = {
	args: {
		options: iconOptions,
		placeholder: 'Select an action',
		ariaLabel: 'Actions'
	}
};

export const Preselected: Story = {
	args: {
		initialValue: 'b'
	}
};

export const DisabledOption: Story = {
	args: {
		options: defaultOptions.map((option) => ({
			...option,
			disabled: option.value === 'b'
		}))
	}
};

export const Disabled: Story = {
	args: {
		disabled: true,
		initialValue: 'b'
	}
};

export const EmptyOptions: Story = {
	args: {
		options: [],
		placeholder: 'No options available'
	}
};

export const LongOptions: Story = {
	args: {
		options: Array.from({ length: 30 }, (_, index) => ({
			value: `option-${index + 1}`,
			label: `Option ${index + 1}`
		}))
	}
};

export const KeyboardNavigation: Story = {
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const trigger = canvas.getByRole('button', {
			name: local('Select an option', 'Option auswählen')
		});

		await step('Focus the trigger', async () => {
			await userEvent.tab();

			await expect(trigger).toHaveFocus();
		});

		await step('Open the dropdown using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Close the dropdown using Escape', async () => {
			await userEvent.keyboard('{Escape}');

			await expect(trigger).toHaveAttribute('aria-expanded', 'false');

			await expect(trigger).toHaveFocus();
		});

		await step('Open the dropdown using ArrowDown', async () => {
			await userEvent.keyboard('{ArrowDown}');

			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		});

		await userEvent.keyboard('{Escape}');
	}
};

export const PopupAlignment: Story = {
	args: {
		options: personOptions,
		placeholder: 'Select a person',
		edgeAlignment: true,
		showSelection: false
	}
};
