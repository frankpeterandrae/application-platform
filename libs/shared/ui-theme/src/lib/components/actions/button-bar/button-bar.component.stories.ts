/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { argsToTemplate, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';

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
		buttonText: 'New',
		color: ButtonColorDefinition.PRIMARY,
		callback: fn()
	},
	{
		buttonText: 'Edit',
		color: ButtonColorDefinition.INFO,
		icon: IconDefinition.BRUSH,
		callback: fn()
	},
	{
		buttonText: 'Delete',
		color: ButtonColorDefinition.DANGER,
		icon: IconDefinition.TRASH_CAN,
		callback: fn()
	}
];

const meta: Meta<ButtonBarComponent> = {
	title: 'Shared UI/Actions/Button Bar',
	component: ButtonBarComponent,
	render: (args) => ({
		props: args,
		moduleMetadata: { imports: [StoryTextPipe] },
		template: `
		<theme-button-bar
			[buttons]="buttons | storyText"
			[ariaLabel]="ariaLabel | storyText"
			${argsToTemplate(args, { exclude: ['buttons', 'ariaLabel'] })}
		/>
	`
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

Each configuration supports optional icon, iconEnd, disabled, color
and native button type. Use computed configurations for reactive
labels or disabled states. Keep callbacks in the consuming component.

## Appearance

- **Separated:** Individual buttons with spacing between them.
- **Grouped:** Connected buttons with a shared border, rounded outer
  corners and separators.

Separated is the default appearance.

## Alignment

| Value | Behavior |
| --- | --- |
| start | Align buttons to the start |
| center | Center the button collection |
| end | Align buttons to the end (default) |
| stretch | Fill the available width |

## Orientation and responsive behavior

Horizontal is the default orientation.

Horizontal grouped buttons automatically switch to a vertical layout
when the available container width is insufficient. The horizontal
layout is restored when enough space becomes available.

Separated horizontal buttons wrap when necessary.

Explicitly vertical button bars retain their orientation.
Button contents are aligned to the start in vertical layouts.

## Interaction modes

### Group

The default mode preserves native button keyboard navigation.
Each enabled button is independently reachable using Tab.

### Toolbar

Toolbar mode provides a single tab stop using roving tabindex.
The last focused action is remembered when leaving and re-entering
the toolbar.

\`\`\`html
<theme-button-bar
	[buttons]="editorActions"
appearance="grouped"
alignment="start"
mode="toolbar"
ariaLabel="Editor actions"
	/>
\`\`\`

## Keyboard interaction

| Key | Group | Toolbar |
| --- | --- | --- |
| Tab | Next enabled button | Leave toolbar |
| Shift + Tab | Previous enabled button | Leave toolbar backwards |
| ArrowLeft / ArrowRight | Native behavior | Horizontal navigation |
| ArrowUp / ArrowDown | Native behavior | Vertical navigation |
| Home | Native behavior | First enabled button |
| End | Native behavior | Last enabled button |
| Enter / Space | Activate button | Activate button |

Toolbar navigation wraps at both ends and skips disabled buttons.
Arrow key navigation follows the effective orientation, including
responsive layout changes.

## Accessibility

- Provide meaningful visible button labels.
- Provide a translated accessible name through ariaLabel.
- Use toolbar mode for composite action collections.
- Use group mode for regular form actions and navigation buttons.
- Preserve native button types for form submission and reset.
- Avoid relying on color alone to communicate an action.
				`
			}
		}
	},
	args: {
		buttons: actionButtons,
		appearance: 'separated',
		alignment: 'end',
		orientation: 'horizontal',
		mode: 'group',
		ariaLabel: 'Form actions'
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
		},
		appearance: {
			control: 'inline-radio',
			options: ['grouped', 'separated'],
			description: 'Visual appearance of the button collection.',
			table: {
				defaultValue: { summary: 'separated' }
			}
		},
		alignment: {
			control: 'inline-radio',
			options: ['start', 'center', 'end', 'stretch'],
			description: 'Horizontal alignment of the button collection.',
			table: {
				defaultValue: { summary: 'end' }
			}
		},
		orientation: {
			control: 'inline-radio',
			options: ['horizontal', 'vertical'],
			description: 'Preferred orientation. Horizontal groups automatically stack when space is insufficient.',
			table: {
				defaultValue: { summary: 'horizontal' }
			}
		},
		mode: {
			control: 'inline-radio',
			options: ['group', 'toolbar'],
			description: 'Defines the semantic role and keyboard interaction model.',
			table: {
				defaultValue: { summary: 'group' }
			}
		},
		ariaLabel: {
			control: 'text',
			description: 'Accessible name of the button group or toolbar.',
			table: {
				type: { summary: 'string' }
			}
		}
	}
};

export default meta;

type Story = StoryObj<ButtonBarComponent>;

export const Playground: Story = {};

export const ActionButtons: Story = {
	args: {
		buttons: actionButtons,
		appearance: 'grouped',
		alignment: 'end',
		ariaLabel: 'Form actions'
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
		buttons: navigationButtons,
		appearance: 'grouped',
		alignment: 'center',
		ariaLabel: 'Page navigation'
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

export const FirstPage: Story = {
	args: {
		...NavigationButtons.args,
		buttons: navigationButtons.map((button, index) => ({
			...button,
			disabled: index === 0
		}))
	}
};

export const LastPage: Story = {
	args: {
		...NavigationButtons.args,
		buttons: navigationButtons.map((button, index) => ({
			...button,
			disabled: index === 1
		}))
	}
};

export const MultipleActions: Story = {
	args: {
		buttons: multipleActionsButtons,
		appearance: 'grouped',
		alignment: 'start',
		mode: 'toolbar',
		ariaLabel: 'Editor actions'
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const toolbar = canvas.getByRole('toolbar', {
			name: local('Editor actions', 'Editoraktionen')
		});

		const create = canvas.getByRole('button', {
			name: local('New', 'Neu')
		});

		const edit = canvas.getByRole('button', {
			name: local('Edit', 'Bearbeiten')
		});

		const remove = canvas.getByRole('button', {
			name: local('Delete', 'Löschen')
		});

		await step('Verify horizontal toolbar semantics', async () => {
			await expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
			await expect(create).toHaveAttribute('tabindex', '0');
			await expect(edit).toHaveAttribute('tabindex', '-1');
			await expect(remove).toHaveAttribute('tabindex', '-1');
		});

		await step('Enter the toolbar using Tab', async () => {
			await userEvent.tab();

			await expect(create).toHaveFocus();
		});

		await step('Move focus using horizontal arrow keys', async () => {
			await userEvent.keyboard('{ArrowRight}');

			await expect(edit).toHaveFocus();
			await expect(edit).toHaveAttribute('tabindex', '0');
			await expect(create).toHaveAttribute('tabindex', '-1');

			await userEvent.keyboard('{ArrowLeft}');

			await expect(create).toHaveFocus();
		});

		await step('Wrap focus at both ends', async () => {
			await userEvent.keyboard('{ArrowLeft}');

			await expect(remove).toHaveFocus();

			await userEvent.keyboard('{ArrowRight}');

			await expect(create).toHaveFocus();
		});

		await step('Navigate using Home and End', async () => {
			await userEvent.keyboard('{End}');

			await expect(remove).toHaveFocus();

			await userEvent.keyboard('{Home}');

			await expect(create).toHaveFocus();
		});

		await step('Restore the last focused action when re-entering the toolbar', async () => {
			await userEvent.keyboard('{ArrowRight}');

			await expect(edit).toHaveFocus();

			await userEvent.tab();

			await expect(toolbar.contains(document.activeElement)).toBe(false);

			await userEvent.tab({ shift: true });

			await expect(edit).toHaveFocus();
			await expect(edit).toHaveFocus();
		});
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

export const VerticalToolbar: Story = {
	args: {
		buttons: multipleActionsButtons.map((button, index) => ({
			...button,
			disabled: index === 1
		})),
		appearance: 'grouped',
		orientation: 'vertical',
		alignment: 'start',
		mode: 'toolbar',
		ariaLabel: 'Editor actions'
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const toolbar = canvas.getByRole('toolbar', {
			name: local('Editor actions', 'Editoraktionen')
		});

		const create = canvas.getByRole('button', {
			name: local('New', 'Neu')
		});

		const edit = canvas.getByRole('button', {
			name: local('Edit', 'Bearbeiten')
		});

		const remove = canvas.getByRole('button', {
			name: local('Delete', 'Löschen')
		});

		await step('Verify vertical toolbar semantics', async () => {
			await expect(toolbar).toHaveAttribute('aria-orientation', 'vertical');
			await expect(edit).toBeDisabled();
		});

		await step('Skip disabled actions when navigating downwards', async () => {
			await userEvent.tab();

			await expect(create).toHaveFocus();

			await userEvent.keyboard('{ArrowDown}');

			await expect(remove).toHaveFocus();
		});

		await step('Skip disabled actions when navigating upwards', async () => {
			await userEvent.keyboard('{ArrowUp}');

			await expect(create).toHaveFocus();
		});

		await step('Ignore horizontal arrow keys', async () => {
			await userEvent.keyboard('{ArrowRight}');

			await expect(create).toHaveFocus();

			await userEvent.keyboard('{ArrowLeft}');

			await expect(create).toHaveFocus();
		});
	}
};

export const SeparatedActions: Story = {
	args: {
		buttons: actionButtons,
		appearance: 'separated',
		alignment: 'end',
		ariaLabel: 'Form actions'
	}
};

export const Stretch: Story = {
	args: {
		buttons: navigationButtons,
		appearance: 'grouped',
		alignment: 'stretch',
		ariaLabel: 'Page navigation'
	}
};

export const SingleButton: Story = {
	args: {
		buttons: [
			{
				buttonText: 'Save',
				color: ButtonColorDefinition.PRIMARY,
				icon: IconDefinition.CHECK,
				callback: fn()
			}
		],
		appearance: 'grouped',
		alignment: 'center',
		ariaLabel: 'Form actions'
	}
};

export const Responsive: Story = {
	args: {
		buttons: multipleActionsButtons,
		appearance: 'grouped',
		alignment: 'start',
		mode: 'toolbar',
		ariaLabel: 'Editor actions'
	},
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const host = canvasElement.querySelector<HTMLElement>('theme-button-bar');

		if (!host) {
			throw new Error('Button bar host not found.');
		}

		const toolbar = canvas.getByRole('toolbar', {
			name: local('Editor actions', 'Editoraktionen')
		});

		const create = canvas.getByRole('button', {
			name: local('New', 'Neu')
		});

		const edit = canvas.getByRole('button', {
			name: local('Edit', 'Bearbeiten')
		});

		const remove = canvas.getByRole('button', {
			name: local('Delete', 'Löschen')
		});

		const originalWidth = host.style.width;

		try {
			await step('Display the toolbar horizontally', async () => {
				host.style.width = '600px';

				await waitFor(async () => {
					await expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
				});

				await userEvent.tab();

				await expect(create).toHaveFocus();

				await userEvent.keyboard('{ArrowRight}');

				await expect(edit).toHaveFocus();
			});

			await step('Switch to vertical orientation when space is limited', async () => {
				host.style.width = '160px';

				await waitFor(async () => {
					await expect(toolbar).toHaveAttribute('aria-orientation', 'vertical');
				});

				await expect(edit).toHaveFocus();
			});

			await step('Adapt keyboard navigation to the vertical layout', async () => {
				await userEvent.keyboard('{ArrowRight}');

				await expect(edit).toHaveFocus();

				await userEvent.keyboard('{ArrowDown}');

				await expect(remove).toHaveFocus();
			});

			await step('Restore horizontal orientation when space becomes available', async () => {
				host.style.width = '600px';

				await waitFor(async () => {
					await expect(toolbar).toHaveAttribute('aria-orientation', 'horizontal');
				});

				await expect(remove).toHaveFocus();

				await userEvent.keyboard('{ArrowLeft}');

				await expect(edit).toHaveFocus();
			});
		} finally {
			host.style.width = originalWidth;
		}
	}
};
