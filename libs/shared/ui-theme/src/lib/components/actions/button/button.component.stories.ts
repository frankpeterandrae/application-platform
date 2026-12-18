/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { argsToTemplate, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { ButtonColorDefinition, IconDefinition } from '../../../enums';
import { expectedText, StoryTextPipe } from '../../../story-text';

import { ButtonComponent } from './button.component';

const meta: Meta<ButtonComponent> = {
	title: 'Shared UI/Actions/Button',
	component: ButtonComponent,
	render: (args) => ({
		props: { ...args, ariaLabel: args.ariaLabel },
		moduleMetadata: { imports: [StoryTextPipe] },
		template: `<theme-button [buttonText]="buttonText | storyText" [ariaLabel]="ariaLabel | storyText" ${argsToTemplate(args, { exclude: ['buttonText', 'ariaLabel'] })} />`
	}),
	tags: ['autodocs'],
	parameters: {
		layout: 'centered',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { ButtonComponent, ButtonColorDefinition, IconDefinition } from '@application-platform/shared/ui-theme';
\`\`\`

Add the component to the imports of your Angular component.

Use buttonClick for actions and type="submit" for native form submission. Expose enum values as readonly class properties for template bindings.

## Usage

\`\`\`html
<theme-button buttonText="Save"
  [color]="ButtonColorDefinition.PRIMARY"
  (buttonClick)="save()" />
\`\`\`

## Accessibility

Use meaningful translated labels. Icon-only buttons require ariaLabel. Use disabled to prevent interaction and ariaExpanded / ariaHaspopup only when controlling an appropriate popup.
				`
			}
		}
	},
	args: {
		buttonText: 'Button',
		color: ButtonColorDefinition.PRIMARY,
		disabled: false,
		iconEnd: false,
		type: 'button',
		buttonClick: fn(),
		keydownEvent: fn()
	},
	argTypes: {
		ariaLabel: {
			control: 'text',
			description: 'Accessible name for icon-only buttons.'
		},
		buttonText: {
			control: 'text',
			description: 'Visible button label.'
		},
		color: {
			control: 'select',
			options: Object.values(ButtonColorDefinition),
			description: 'Semantic color variant.'
		},
		icon: {
			control: 'select',
			options: Object.values(IconDefinition),
			description: 'Optional SVG icon.'
		},
		iconEnd: {
			control: 'boolean',
			description: 'Displays the icon after the text.'
		},
		disabled: {
			control: 'boolean',
			description: 'Disables button interaction.'
		},
		type: {
			control: 'select',
			options: ['button', 'submit', 'reset'],
			description: 'Native HTML button type.'
		},
		ariaExpanded: {
			control: 'boolean',
			description: 'Expanded state of a controlled element.'
		},
		ariaHaspopup: {
			control: 'select',
			options: ['menu', 'listbox', 'tree', 'grid', 'dialog', 'true'],
			description: 'Type of popup controlled by the button.'
		},
		buttonClick: {
			action: 'buttonClick',
			description: 'Emitted when the button is activated.'
		},
		keydownEvent: {
			action: 'keydownEvent',
			description: 'Emitted for native keydown events.'
		}
	}
};

export default meta;

type Story = StoryObj<ButtonComponent>;

export const Playground: Story = {
	play: async ({ canvas, userEvent, args, globals }) => {
		const local = expectedText(globals);
		const button = canvas.getByRole('button', {
			name: local('Button', 'Schaltfläche')
		});

		await expect(button).toBeEnabled();

		await userEvent.click(button);

		await expect(args.buttonClick).toHaveBeenCalledOnce();
	}
};

export const Default: Story = {
	args: {
		color: ButtonColorDefinition.DEFAULT
	}
};

export const Primary: Story = {};

export const Success: Story = {
	args: {
		color: ButtonColorDefinition.SUCCESS,
		buttonText: 'Save'
	}
};

export const Danger: Story = {
	args: {
		color: ButtonColorDefinition.DANGER,
		buttonText: 'Delete'
	}
};

export const Warning: Story = {
	args: {
		color: ButtonColorDefinition.WARNING,
		buttonText: 'Warning'
	}
};

export const Info: Story = {
	args: {
		color: ButtonColorDefinition.INFO,
		buttonText: 'Information'
	}
};

export const WithoutColor: Story = {
	args: {
		color: undefined
	}
};

export const Disabled: Story = {
	args: {
		disabled: true
	},
	play: async ({ canvas, args }) => {
		const button = canvas.getByRole('button');

		await expect(button).toBeDisabled();
		await expect(args.buttonClick).not.toHaveBeenCalled();
	}
};

export const LeadingIcon: Story = {
	args: {
		buttonText: 'Search',
		icon: IconDefinition.SEARCH
	}
};

export const TrailingIcon: Story = {
	args: {
		buttonText: 'Next',
		icon: IconDefinition.CARET_RIGHT,
		iconEnd: true
	}
};

export const IconOnly: Story = {
	args: {
		buttonText: undefined,
		icon: IconDefinition.SEARCH,
		ariaLabel: 'Search'
	},
	parameters: {
		docs: {
			description: {
				story: 'Icon-only button with an explicit accessible name.'
			}
		}
	}
};

export const KeyboardActivation: Story = {
	args: {
		buttonText: 'Keyboard action'
	},
	play: async ({ canvas, userEvent, args, globals }) => {
		const local = expectedText(globals);
		const button = canvas.getByRole('button', {
			name: local('Keyboard action', 'Tastaturaktion')
		});

		await userEvent.tab();

		await expect(button).toHaveFocus();

		await userEvent.keyboard('{Enter}');

		await expect(args.buttonClick).toHaveBeenCalledOnce();
		await expect(args.keydownEvent).toHaveBeenCalled();
	}
};
