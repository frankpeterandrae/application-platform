/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { argsToTemplate, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';

import { ThemeColorDefinition } from '../../../enums';
import { expectedText, StoryTextPipe } from '../../../story-text';

import { StatusIndicatorComponent } from './status-indicator.component';

const meta: Meta<StatusIndicatorComponent> = {
	title: 'Shared UI/Display/Status Indicator',
	component: StatusIndicatorComponent,
	parameters: {
		layout: 'centered'
	},
	render: (args) => ({
		props: args,
		moduleMetadata: { imports: [StoryTextPipe] },
		template: `<theme-status-indicator [label]="label | storyText" [ariaLabel]="ariaLabel | storyText" ${argsToTemplate(args, { exclude: ['label', 'ariaLabel'] })} />`
	}),
	tags: ['!autodocs'],
	args: {
		active: false,
		color: ThemeColorDefinition.SUCCESS,
		label: 'Disconnected'
	},
	argTypes: {
		active: {
			control: 'boolean',
			description: 'Whether the LED is illuminated.'
		},
		color: {
			control: 'text',
			description: 'CSS color of the active LED.'
		},
		label: {
			control: 'text',
			description: 'Visible and accessible status description.'
		},
		ariaLabel: {
			control: 'text',
			description: 'Accessible status description without visible text.'
		}
	}
};

export default meta;

type Story = StoryObj<StatusIndicatorComponent>;

export const Inactive: Story = {
	args: {
		active: false,
		label: 'Disconnected'
	},
	play: async ({ canvas, globals }) => {
		const local = expectedText(globals);
		const status = canvas.getByRole('status');

		await expect(status).toHaveTextContent(local('Disconnected', 'Getrennt'));
		await expect(status).not.toHaveClass('fpa-status-indicator-active');
	}
};

export const Active: Story = {
	args: {
		active: true,
		label: 'Connected'
	},
	play: async ({ canvas, globals }) => {
		const local = expectedText(globals);
		const status = canvas.getByRole('status');

		await expect(status).toHaveTextContent(local('Connected', 'Verbunden'));
		await expect(status).toHaveClass('fpa-status-indicator-active');
	}
};

export const Warning: Story = {
	args: {
		active: true,
		color: 'var(--fpa-warning)',
		label: 'Connection unstable'
	}
};

export const ErrorState: Story = {
	args: {
		active: true,
		color: 'var(--fpa-danger)',
		label: 'Connection failed'
	}
};

export const CustomColor: Story = {
	args: {
		active: true,
		color: '#a855f7',
		label: 'Custom status'
	}
};

export const InactiveWithCustomColor: Story = {
	args: {
		active: false,
		color: 'var(--fpa-danger)',
		label: 'Track power off'
	}
};

export const ActiveWithoutLabel: Story = {
	args: {
		active: true,
		label: '',
		ariaLabel: 'Connected'
	}
};

export const InactiveWithoutLabel: Story = {
	args: {
		active: false,
		label: '',
		ariaLabel: 'Disconnected'
	}
};
