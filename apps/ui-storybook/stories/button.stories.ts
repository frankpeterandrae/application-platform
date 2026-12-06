import { ButtonColorDefinition, ButtonComponent, IconDefinition } from '@application-platform/shared/ui-theme';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

const meta = {
	title: 'Actions/Button',
	component: ButtonComponent,
	tags: ['autodocs'],
	parameters: { a11y: { test: 'error' }, docs: { source: { language: 'html' } } },
	args: {
		buttonText: 'Save',
		color: ButtonColorDefinition.PRIMARY,
		disabled: false,
		iconEnd: false,
		buttonClick: fn()
	},
	argTypes: {
		color: { control: 'select', options: Object.values(ButtonColorDefinition) },
		buttonText: { control: 'text' },
		disabled: { control: 'boolean' },
		iconEnd: { control: 'boolean' }
	}
} satisfies Meta<ButtonComponent>;

export default meta;
type Story = StoryObj<ButtonComponent>;

export const Default: Story = {
	parameters: {
		docs: { source: { code: '<theme-button buttonText="Save" [color]="ButtonColorDefinition.PRIMARY" (buttonClick)="save()" />' } }
	},
	play: async ({ canvas, userEvent, args }) => {
		await userEvent.click(canvas.getByRole('button', { name: args.buttonText }));
		await expect(args.buttonClick).toHaveBeenCalledTimes(1);
	}
};

export const WithIcon: Story = {
	args: { icon: IconDefinition.CHECK },
	parameters: {
		docs: {
			source: {
				code: `<theme-button
  buttonText="Save"
  [color]="ButtonColorDefinition.PRIMARY"
  [icon]="IconDefinition.CHECK"
  (buttonClick)="save()"
/>`
			}
		}
	}
};

export const Disabled: Story = {
	args: { disabled: true },
	parameters: {
		docs: {
			source: { code: '<theme-button buttonText="Save" [color]="ButtonColorDefinition.PRIMARY" [disabled]="true" />' }
		}
	}
};
