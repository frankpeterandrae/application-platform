import { IconDefinition, InputComponent } from '@application-platform/shared/ui-theme';
import { componentWrapperDecorator, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

const meta = {
	title: 'Forms/Input',
	component: InputComponent,
	tags: ['autodocs'],
	decorators: [
		componentWrapperDecorator(
			(story) => `<div data-testid="input-example" style="width: 320px; max-width: 100%; padding: 8px">${story}</div>`
		)
	],
	parameters: { a11y: { test: 'error' }, docs: { source: { language: 'html' } } },
	args: {
		id: 'storybook-input',
		label: 'Search',
		disabled: false,
		isDynamic: true,
		valueChange: fn()
	},
	argTypes: {
		label: { control: 'text' },
		placeholder: { control: 'text' },
		disabled: { control: 'boolean' },
		isDynamic: { control: 'boolean' }
	}
} satisfies Meta<InputComponent>;

export default meta;
type Story = StoryObj<InputComponent>;

export const Default: Story = {
	parameters: {
		docs: { source: { code: '<theme-input id="catalog-search" label="Search" (valueChange)="onSearchChange($event)" />' } }
	}
};

export const FilledWithIcon: Story = {
	args: { icon: IconDefinition.SEARCH },
	parameters: {
		docs: {
			source: {
				code: `<theme-input
  id="catalog-search"
  label="Search"
  [icon]="IconDefinition.SEARCH"
  [formControl]="search"
/>`
			}
		}
	},
	play: async ({ canvas, userEvent, args }) => {
		const input = canvas.getByRole('textbox', { name: args.label });
		await userEvent.type(input, 'Watercolour');
		await userEvent.tab();
		await expect(input).toHaveValue('Watercolour');
		await expect(args.valueChange).toHaveBeenLastCalledWith('Watercolour');
	}
};

export const Disabled: Story = {
	args: { disabled: true },
	parameters: {
		docs: { source: { code: '<theme-input id="catalog-search" label="Search" [disabled]="true" />' } }
	}
};
