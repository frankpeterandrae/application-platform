/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { JsonPipe } from '@angular/common';
import { Component, effect, input, output } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { RangeInputComponent } from './range-input.component';
import type { RangeInputMode, RangeInputOrientation, RangeInputValue } from './range-input.model';

/**
 * Storybook host demonstrating the range input.
 */

/**
 * Storybook host demonstrating the range input
 * with template-driven and reactive forms.
 */
@Component({
	selector: 'theme-range-input-story-host',
	imports: [RangeInputComponent, FormsModule, ReactiveFormsModule, JsonPipe],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			@if (useReactiveForms()) {
				<theme-range-input
					[mode]="mode()"
					[min]="min()"
					[max]="max()"
					[step]="step()"
					[label]="text(label())"
					[fromLabel]="text(fromLabel())"
					[toLabel]="text(toLabel())"
					[disabled]="disabled()"
					[formControl]="control"
					[showInput]="showInput()"
					[orientation]="orientation()"
					(valueChange)="valueChange.emit($event)"
				/>

				@if (showFormState()) {
					<div class="fpa-small">
						<p>{{ text('Value') }}: {{ control.value | json }}</p>
						<p>{{ text('Dirty') }}: {{ text(control.dirty ? 'true' : 'false') }}</p>
						<p>{{ text('Touched') }}: {{ text(control.touched ? 'true' : 'false') }}</p>
						<p>{{ text('Disabled') }}: {{ text(control.disabled ? 'true' : 'false') }}</p>
					</div>
				}
			} @else {
				<theme-range-input
					[mode]="mode()"
					[min]="min()"
					[max]="max()"
					[step]="step()"
					[label]="text(label())"
					[fromLabel]="text(fromLabel())"
					[toLabel]="text(toLabel())"
					[disabled]="disabled()"
					[ngModel]="value()"
					[showInput]="showInput()"
					[orientation]="orientation()"
					(valueChange)="valueChange.emit($event)"
				/>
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
class RangeInputStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('range');
	public readonly mode = input<RangeInputMode>('single');

	public readonly min = input(0);
	public readonly max = input(100);
	public readonly step = input(1);

	public readonly label = input<string>();
	public readonly fromLabel = input<string>();
	public readonly toLabel = input<string>();

	public readonly disabled = input(false);

	public readonly value = input<RangeInputValue>(40);
	public readonly showInput = input(false);

	public readonly orientation = input<RangeInputOrientation>('horizontal');

	public readonly useReactiveForms = input(false);
	public readonly formDisabled = input(false);
	public readonly showFormState = input(false);

	public readonly valueChange = output<RangeInputValue>();

	protected readonly control = new FormControl<RangeInputValue>(40, {
		nonNullable: true
	});

	constructor() {
		effect(() => {
			const value = this.value();

			this.control.setValue(typeof value === 'number' ? value : { ...value }, { emitEvent: false });
		});

		effect(() => {
			if (this.formDisabled()) {
				this.control.disable({ emitEvent: false });
			} else {
				this.control.enable({ emitEvent: false });
			}
		});
	}
}

const meta: Meta<RangeInputStoryHostComponent> = {
	title: 'Shared UI/Forms/Range Input',
	component: RangeInputStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { RangeInputComponent, type RangeInputValue, type RangeValue } from '@application-platform/shared-ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

Numeric slider with single and range modes, horizontal and vertical orientation and optional numeric inputs.

## Reactive Forms

\`\`\`typescript
protected readonly volumeControl = new FormControl(40, { nonNullable: true });
protected readonly rangeControl = new FormControl<RangeValue>(
  { from: 20, to: 80 }, { nonNullable: true }
);
\`\`\`

Import FormControl and ReactiveFormsModule from @angular/forms and add ReactiveFormsModule to the consuming component imports. For the disabled example, initialize disabledRangeControl with new FormControl<RangeValue>({ value: { from: 25, to: 75 }, disabled: true }, { nonNullable: true }).

\`\`\`html
<theme-range-input mode="range" [min]="0" [max]="100"
  [step]="5" fromLabel="Minimum" toLabel="Maximum"
  [formControl]="rangeControl" />
\`\`\`

Single mode uses a number; range mode uses { from: number; to: number }. RangeInputValue is their union. Supply a valid scale and positive step. Use showInput for precise numeric entry and orientation="vertical" for a vertical slider.

## Template-driven forms

Import FormsModule and bind [(ngModel)] to a numeric property or range object matching the mode.

\`\`\`typescript
protected volume = 40;
protected range: RangeValue = { from: 20, to: 80 };
\`\`\`

## Accessibility and form state

Provide a meaningful label in single mode and distinct fromLabel and toLabel in range mode. Translate labels. Disable via the FormControl. valueChange emits user-driven changes. The value, useReactiveForms, formDisabled and showFormState controls belong to the story host.
				`
			},
			source: {
				language: 'html',
				code: `<theme-range-input label="Volume" [min]="0" [max]="100"
	[formControl]="volumeControl" />`
			}
		}
	},
	args: {
		mode: 'single',
		min: 0,
		max: 100,
		step: 1,
		label: 'Volume',
		fromLabel: 'Minimum',
		toLabel: 'Maximum',
		disabled: false,
		value: 40,
		showInput: false,
		orientation: 'horizontal',
		useReactiveForms: false,
		formDisabled: false,
		showFormState: false,
		valueChange: fn()
	},
	argTypes: {
		mode: {
			control: 'select',
			options: ['single', 'range'],
			description: 'Number of slider handles.'
		},
		min: {
			control: 'number',
			description: 'Minimum scale value.'
		},
		max: {
			control: 'number',
			description: 'Maximum scale value.'
		},
		step: {
			control: {
				type: 'number',
				min: 0.01
			},
			description: 'Increment between valid values.'
		},
		label: {
			control: 'text',
			if: {
				arg: 'mode',
				eq: 'single'
			}
		},
		fromLabel: {
			control: 'text',
			if: {
				arg: 'mode',
				eq: 'range'
			}
		},
		toLabel: {
			control: 'text',
			if: {
				arg: 'mode',
				eq: 'range'
			}
		},
		disabled: {
			control: 'boolean'
		},
		value: {
			control: 'object',
			description: 'Initial value provided by Angular Forms.'
		},
		showInput: {
			control: 'boolean',
			description: 'Shows numeric inputs for precise value entry.'
		},
		orientation: {
			control: 'select',
			options: ['horizontal', 'vertical'],
			description: 'Orientation of the slider.'
		},
		useReactiveForms: {
			control: 'boolean',
			description: 'Connects the range input to a FormControl.',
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
			description: 'Disables the associated FormControl.',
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
		valueChange: {
			action: 'valueChange',
			description: 'Emits a number in single mode or a RangeValue object in range mode.'
		}
	}
};

export default meta;

type Story = StoryObj<RangeInputStoryHostComponent>;

const testOverlappingHandles: NonNullable<Story['play']> = async ({ canvas, userEvent, step }) => {
	const from = canvas.getByRole('slider', {
		name: 'Minimum'
	});

	const to = canvas.getByRole('slider', {
		name: 'Maximum'
	});

	await step('Verify overlapping handles', async () => {
		await expect(from).toHaveValue('50');
		await expect(to).toHaveValue('50');
	});

	await step('Focus the lower handle independently', async () => {
		await userEvent.tab();

		await expect(from).toHaveFocus();

		await expect(from).toHaveClass('fpa-range-handle-active');
	});

	await step('Focus the upper handle independently', async () => {
		await userEvent.tab();

		await expect(to).toHaveFocus();

		await expect(to).toHaveClass('fpa-range-handle-active');

		await expect(from).not.toHaveClass('fpa-range-handle-active');
	});
};

export const Single: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="100"
	label="Volume"
	[ngModel]="40" />`
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const slider = canvas.getByRole('slider', {
			name: local('Volume', 'Lautstärke')
		});

		await step('Focus the slider using the keyboard', async () => {
			await userEvent.tab();

			await expect(slider).toHaveFocus();
			await expect(slider).toHaveValue('40');
		});

		await step('Leave the slider using the keyboard', async () => {
			await userEvent.tab();

			await expect(slider).not.toHaveFocus();
		});
	}
};

export const Dual: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 25, to: 75 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		value: {
			from: 25,
			to: 75
		}
	},
	play: async ({ canvas, userEvent, step }) => {
		const from = canvas.getByRole('slider', {
			name: 'Minimum'
		});

		const to = canvas.getByRole('slider', {
			name: 'Maximum'
		});

		await step('Focus the lower handle', async () => {
			await userEvent.tab();

			await expect(from).toHaveFocus();
		});

		await step('Focus the upper handle', async () => {
			await userEvent.tab();

			await expect(to).toHaveFocus();
		});

		await step('Return to the lower handle', async () => {
			await userEvent.tab({ shift: true });

			await expect(from).toHaveFocus();
		});
	}
};

export const SingleDisabled: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="100" [disabled]="true"
	label="Volume"
	[ngModel]="40" />`
			}
		}
	},
	args: {
		disabled: true
	}
};

export const DualDisabled: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100" [disabled]="true"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 25, to: 75 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		disabled: true,
		value: {
			from: 25,
			to: 75
		}
	}
};

export const CustomStep: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="100" [step]="10"
	label="Volume"
	[ngModel]="40" />`
			}
		}
	},
	args: {
		step: 10,
		value: 40
	}
};

export const DecimalValues: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="1" [step]="0.1"
	label="Opacity"
	[ngModel]="0.4" />`
			}
		}
	},
	args: {
		min: 0,
		max: 1,
		step: 0.1,
		value: 0.4,
		label: 'Opacity'
	}
};

export const UnevenStep: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="100" [step]="30" [showInput]="true"
	label="Volume"
	[ngModel]="100" />`
			}
		}
	},
	args: {
		min: 0,
		max: 100,
		step: 30,
		value: 100,
		showInput: true
	}
};

export const FractionalStep: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="1" [step]="0.025" [showInput]="true"
	label="Volume"
	[ngModel]="0.375" />`
			}
		}
	},
	args: {
		min: 0,
		max: 1,
		step: 0.025,
		value: 0.375,
		showInput: true
	}
};

export const ReversedRange: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100" [showInput]="true"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 80, to: 20 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		value: {
			from: 80,
			to: 20
		},
		showInput: true
	}
};

export const NegativeValues: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="-50" [max]="50" [step]="5"
	label="Temperature"
	[ngModel]="-15" />`
			}
		}
	},
	args: {
		min: -50,
		max: 50,
		step: 5,
		value: -15,
		label: 'Temperature'
	}
};

export const OverlappingHandles: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 50, to: 50 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		value: {
			from: 50,
			to: 50
		}
	},
	play: testOverlappingHandles
};

export const OverlappingAtMinimum: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 0, to: 0 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		value: {
			from: 0,
			to: 0
		}
	}
};

export const OverlappingAtMaximum: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 100, to: 100 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		value: {
			from: 100,
			to: 100
		}
	}
};

export const SingleWithInput: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="100" [showInput]="true"
	label="Volume"
	[ngModel]="40" />`
			}
		}
	},
	args: {
		showInput: true
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);
		const slider = canvas.getByRole('slider', {
			name: local('Volume', 'Lautstärke')
		});

		const numeric = canvas.getByRole('spinbutton', {
			name: local('Volume', 'Lautstärke')
		});

		await step('Enter a new value without committing it', async () => {
			await userEvent.clear(numeric);
			await userEvent.type(numeric, '65');

			await expect(numeric).toHaveValue(65);
			await expect(slider).toHaveValue('40');
		});

		await step('Commit the value using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(slider).toHaveValue('65');
			await expect(numeric).toHaveValue(65);
		});

		await step('Restore an empty numeric input on blur', async () => {
			await userEvent.clear(numeric);
			await userEvent.tab();

			await expect(numeric).toHaveValue(65);
			await expect(slider).toHaveValue('65');
		});
	}
};

export const DualWithInputs: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100" [showInput]="true"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 25, to: 75 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		showInput: true,
		value: {
			from: 25,
			to: 75
		}
	},
	play: async ({ canvas, userEvent, step }) => {
		const fromSlider = canvas.getByRole('slider', {
			name: 'Minimum'
		});

		const toSlider = canvas.getByRole('slider', {
			name: 'Maximum'
		});

		const fromInput = canvas.getByRole('spinbutton', {
			name: 'Minimum'
		});

		const toInput = canvas.getByRole('spinbutton', {
			name: 'Maximum'
		});

		await step('Update the lower boundary', async () => {
			await userEvent.clear(fromInput);
			await userEvent.type(fromInput, '40');
			await userEvent.keyboard('{Enter}');

			await expect(fromSlider).toHaveValue('40');

			await expect(toInput).toHaveAttribute('min', '40');

			await expect(toSlider).toHaveAttribute('aria-valuemin', '40');
		});

		await step('Update the upper boundary on blur', async () => {
			await userEvent.clear(toInput);
			await userEvent.type(toInput, '60');
			await userEvent.tab();

			await expect(toSlider).toHaveValue('60');

			await expect(fromInput).toHaveAttribute('max', '60');

			await expect(fromSlider).toHaveAttribute('aria-valuemax', '60');
		});

		await step('Prevent the lower boundary from crossing the upper boundary', async () => {
			await userEvent.clear(fromInput);
			await userEvent.type(fromInput, '90');
			await userEvent.keyboard('{Enter}');

			await expect(fromInput).toHaveValue(60);
			await expect(fromSlider).toHaveValue('60');
			await expect(toSlider).toHaveValue('60');
		});
	}
};

export const DisabledWithInputs: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100" [disabled]="true" [showInput]="true"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 25, to: 75 }" />`
			}
		}
	},
	args: {
		mode: 'range',
		showInput: true,
		disabled: true,
		value: {
			from: 25,
			to: 75
		}
	},
	play: async ({ canvas, userEvent, step }) => {
		const controls = [...canvas.getAllByRole('slider'), ...canvas.getAllByRole('spinbutton')];

		await step('Verify that all controls are disabled', async () => {
			await expect(controls).toHaveLength(4);

			for (const control of controls) {
				await expect(control).toBeDisabled();
			}
		});

		await step('Skip disabled controls during keyboard navigation', async () => {
			await userEvent.tab();

			for (const control of controls) {
				await expect(control).not.toHaveFocus();
			}
		});
	}
};

export const VerticalSingle: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input orientation="vertical"
	[min]="0" [max]="100"
	label="Volume"
	[ngModel]="40" />`
			}
		}
	},
	args: {
		orientation: 'vertical'
	}
};

export const VerticalDual: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range" orientation="vertical"
	[min]="0" [max]="100"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 25, to: 75 }" />`
			}
		}
	},
	args: {
		orientation: 'vertical',
		mode: 'range',
		value: {
			from: 25,
			to: 75
		}
	}
};

export const VerticalWithInputs: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range" orientation="vertical"
	[min]="0" [max]="100" [showInput]="true"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 25, to: 75 }" />`
			}
		}
	},
	args: {
		orientation: 'vertical',
		mode: 'range',
		showInput: true,
		value: {
			from: 25,
			to: 75
		}
	},
	play: async ({ canvas, userEvent, step }) => {
		const fromInput = canvas.getByRole('spinbutton', {
			name: 'Minimum'
		});

		const fromSlider = canvas.getByRole('slider', {
			name: 'Minimum'
		});

		const toSlider = canvas.getByRole('slider', {
			name: 'Maximum'
		});

		const toInput = canvas.getByRole('spinbutton', {
			name: 'Maximum'
		});

		await step('Verify vertical slider semantics', async () => {
			await expect(fromSlider).toHaveAttribute('aria-orientation', 'vertical');

			await expect(toSlider).toHaveAttribute('aria-orientation', 'vertical');
		});

		await step('Navigate through all controls', async () => {
			for (const control of [fromInput, fromSlider, toSlider, toInput]) {
				await userEvent.tab();

				await expect(control).toHaveFocus();
			}
		});

		await step('Update the upper boundary', async () => {
			await userEvent.clear(toInput);
			await userEvent.type(toInput, '85');
			await userEvent.keyboard('{Enter}');

			await expect(toSlider).toHaveValue('85');
		});
	}
};

export const VerticalOverlapping: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range" orientation="vertical"
	[min]="0" [max]="100"
	fromLabel="Minimum" toLabel="Maximum"
	[ngModel]="{ from: 50, to: 50 }" />`
			}
		}
	},
	args: {
		orientation: 'vertical',
		mode: 'range',
		value: {
			from: 50,
			to: 50
		}
	},
	play: testOverlappingHandles
};

export const ReactiveFormsSingle: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input
	[min]="0" [max]="100" [showInput]="true"
	label="Volume"
	[formControl]="volumeControl" />`
			}
		}
	},
	args: {
		mode: 'single',
		value: 40,
		showInput: true,
		useReactiveForms: true,
		showFormState: true
	},
	play: async ({ canvas, userEvent, args, step, globals }) => {
		const local = expectedText(globals);
		const slider = canvas.getByRole('slider', {
			name: local('Volume', 'Lautstärke')
		});

		const numeric = canvas.getByRole('spinbutton', {
			name: local('Volume', 'Lautstärke')
		});

		await step('Verify the initial form state', async () => {
			await expect(slider).toHaveValue('40');
			await expect(numeric).toHaveValue(40);

			await expect(canvas.getByText(local('Value: 40', 'Wert: 40'))).toBeVisible();

			await expect(canvas.getByText(local('Dirty: false', 'Geändert: nein'))).toBeVisible();

			await expect(canvas.getByText(local('Touched: false', 'Berührt: nein'))).toBeVisible();
		});

		await step('Update the value using the numeric input', async () => {
			await userEvent.clear(numeric);
			await userEvent.type(numeric, '41');
			await userEvent.keyboard('{Enter}');

			await expect(slider).toHaveValue('41');
			await expect(numeric).toHaveValue(41);

			await expect(canvas.getByText(local('Value: 41', 'Wert: 41'))).toBeVisible();

			await expect(canvas.getByText(local('Dirty: true', 'Geändert: ja'))).toBeVisible();

			await expect(args.valueChange).toHaveBeenLastCalledWith(41);
		});

		await step('Leave the control', async () => {
			await userEvent.tab();

			await expect(canvas.getByText(local('Touched: true', 'Berührt: ja'))).toBeVisible();
		});
	}
};

export const ReactiveFormsDual: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100" [showInput]="true"
	fromLabel="Minimum" toLabel="Maximum"
	[formControl]="rangeControl" />`
			}
		}
	},
	args: {
		mode: 'range',
		value: {
			from: 25,
			to: 75
		},
		showInput: true,
		useReactiveForms: true,
		showFormState: true
	},
	play: async ({ canvas, userEvent, args, step, globals }) => {
		const local = expectedText(globals);
		const from = canvas.getByRole('slider', {
			name: 'Minimum'
		});

		const to = canvas.getByRole('slider', {
			name: 'Maximum'
		});

		const fromInput = canvas.getByRole('spinbutton', {
			name: 'Minimum'
		});

		const toInput = canvas.getByRole('spinbutton', {
			name: 'Maximum'
		});

		await step('Update the lower boundary', async () => {
			await userEvent.clear(fromInput);
			await userEvent.type(fromInput, '26');
			await userEvent.keyboard('{Enter}');

			await expect(from).toHaveValue('26');
			await expect(to).toHaveValue('75');

			await expect(canvas.getByText(local('Value: { "from": 26, "to": 75 }', 'Wert: { "from": 26, "to": 75 }'))).toBeVisible();

			await expect(args.valueChange).toHaveBeenLastCalledWith({
				from: 26,
				to: 75
			});
		});

		await step('Move focus within the range input', async () => {
			for (const control of [from, to, toInput]) {
				await userEvent.tab();

				await expect(control).toHaveFocus();

				await expect(canvas.getByText(local('Touched: false', 'Berührt: nein'))).toBeVisible();
			}
		});

		await step('Update the upper boundary', async () => {
			await userEvent.clear(toInput);
			await userEvent.type(toInput, '74');
			await userEvent.keyboard('{Enter}');

			await expect(from).toHaveValue('26');
			await expect(to).toHaveValue('74');

			await expect(canvas.getByText(local('Value: { "from": 26, "to": 74 }', 'Wert: { "from": 26, "to": 74 }'))).toBeVisible();

			await expect(args.valueChange).toHaveBeenLastCalledWith({
				from: 26,
				to: 74
			});
		});

		await step('Leave the entire range input', async () => {
			await userEvent.tab();

			await expect(canvas.getByText(local('Touched: true', 'Berührt: ja'))).toBeVisible();
		});
	}
};

export const ReactiveFormsDisabled: Story = {
	parameters: {
		docs: {
			source: {
				language: 'html',
				code: `<theme-range-input mode="range"
	[min]="0" [max]="100" [showInput]="true"
	fromLabel="Minimum" toLabel="Maximum"
	[formControl]="disabledRangeControl" />`
			}
		}
	},
	args: {
		mode: 'range',
		value: {
			from: 25,
			to: 75
		},
		showInput: true,
		useReactiveForms: true,
		formDisabled: true,
		showFormState: true
	},
	play: async ({ canvas, globals }) => {
		const local = expectedText(globals);
		const controls = [...canvas.getAllByRole('slider'), ...canvas.getAllByRole('spinbutton')];

		await expect(controls).toHaveLength(4);

		for (const control of controls) {
			await expect(control).toBeDisabled();
		}

		await expect(canvas.getByText(local('Disabled: true', 'Deaktiviert: ja'))).toBeVisible();
	}
};
