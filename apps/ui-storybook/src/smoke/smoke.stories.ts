/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Meta, StoryObj } from '@storybook/angular-vite';

import { SmokeComponent } from './smoke.component';

const meta: Meta<SmokeComponent> = {
	title: 'Internal/Smoke',
	component: SmokeComponent
};

export default meta;

type Story = StoryObj<SmokeComponent>;

export const Default: Story = {
	args: {
		text: 'Storybook works!'
	}
};
