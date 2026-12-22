/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { TooltipDirective } from './tooltip.directive';

type TooltipHostType = 'button' | 'text';

@Component({
	selector: 'theme-tooltip-story-host',
	imports: [TooltipDirective],
	template: `
		<div class="tooltip-container">
			@if (hostType() === 'button') {
				<button type="button" [themeTooltip]="text(tooltip())">{{ text(label()) }}</button>
			} @else {
				<span tabindex="0" [themeTooltip]="text(tooltip())">
					{{ text(label()) }}
				</span>
			}
		</div>
	`,
	styles: `
		:host {
			display: block;
		}

		.tooltip-container {
			display: flex;
			align-items: center;
			justify-content: center;
			min-height: 12rem;
		}
	`
})
class TooltipStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('tooltip');

	/** Additional information displayed by the tooltip. */
	public readonly tooltip = input('Additional information about this action');

	/** Visible label of the host element. */
	public readonly label = input('More information');

	/** Element to which the directive is applied. */
	public readonly hostType = input<TooltipHostType>('button');
}

const meta: Meta<TooltipStoryHostComponent> = {
	title: 'Shared UI/Directives/Tooltip',
	component: TooltipStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { TooltipDirective } from '@application-platform/shared-ui-theme';
\`\`\`

Displays supplementary plain text when the host is hovered or receives focus.

## Usage

\`\`\`html
<button type="button" themeTooltip="Additional information">
  More information
</button>
\`\`\`

Import TooltipDirective in the consuming component. Bind [themeTooltip] to a translated string for reactive text. Empty and whitespace-only strings do not create a tooltip.

## Accessibility

Use a focusable host with an independent accessible name. The tooltip has role="tooltip" and is linked through aria-describedby while visible. Do not place interactive content or essential instructions exclusively in a tooltip.

## Current limitations

The tooltip is appended inside the host and positioned below it. Overflow containers may clip it. The directive sets relative positioning on the host. Hover and focus are not independently tracked, and Escape dismissal is not implemented. The CDK Overlay redesign is tracked separately.

The label and hostType controls belong to the story host; themeTooltip is the directive input.
				`
			},
			source: {
				code: `
<button
	type="button"
	themeTooltip="Additional information"
>
	More information
</button>
				`.trim(),
				language: 'html'
			}
		}
	},
	args: {
		tooltip: 'Additional information about this action',
		label: 'More information',
		hostType: 'button'
	},
	argTypes: {
		tooltip: {
			control: 'text',
			description: 'Text passed to the themeTooltip directive.',
			table: {
				category: 'Tooltip Directive'
			}
		},
		label: {
			control: 'text',
			description: 'Visible text of the host element.',
			table: {
				category: 'Storybook Host'
			}
		},
		hostType: {
			control: 'select',
			options: ['button', 'text'],
			description: 'Element hosting the tooltip directive.',
			table: {
				category: 'Storybook Host'
			}
		}
	}
};

export default meta;

type Story = StoryObj<TooltipStoryHostComponent>;

export const Playground: Story = {};

export const Button: Story = {};

export const Text: Story = {
	args: {
		hostType: 'text',
		label: 'Hover over this text',
		tooltip: 'This text provides additional information'
	}
};

export const LongContent: Story = {
	args: {
		tooltip: 'This tooltip contains a longer description ' + 'to demonstrate how extensive content is displayed.'
	}
};

export const EmptyContent: Story = {
	args: {
		tooltip: ''
	},
	play: async ({ canvas, userEvent, globals }) => {
		const local = expectedText(globals);

		const button = canvas.getByRole('button', {
			name: local('More information', 'Weitere Informationen')
		});

		await userEvent.hover(button);

		await expect(canvas.queryByRole('tooltip')).not.toBeInTheDocument();

		await expect(button).not.toHaveAttribute('aria-describedby');
	}
};

export const WhitespaceContent: Story = {
	args: {
		tooltip: '   '
	}
};

export const MouseInteraction: Story = {
	play: async ({ canvas, userEvent, globals, step }) => {
		const local = expectedText(globals);

		const button = canvas.getByRole('button', {
			name: local('More information', 'Weitere Informationen')
		});

		await step('Show tooltip on hover', async () => {
			await userEvent.hover(button);

			const tooltip = await canvas.findByRole('tooltip');

			await expect(tooltip).toBeVisible();

			await expect(tooltip).toHaveTextContent(
				local('Additional information about this action', 'Zusätzliche Informationen zu dieser Aktion')
			);

			await expect(button).toHaveAttribute('aria-describedby', tooltip.id);
		});

		await step('Hide tooltip when leaving the host', async () => {
			await userEvent.unhover(button);

			await waitFor(async () => {
				await expect(canvas.queryByRole('tooltip')).not.toBeInTheDocument();
			});

			await expect(button).not.toHaveAttribute('aria-describedby');
		});
	}
};

export const KeyboardInteraction: Story = {
	play: async ({ canvas, userEvent, globals, step }) => {
		const local = expectedText(globals);

		const button = canvas.getByRole('button', {
			name: local('More information', 'Weitere Informationen')
		});

		await step('Show tooltip on keyboard focus', async () => {
			await userEvent.tab();

			await expect(button).toHaveFocus();

			const tooltip = await canvas.findByRole('tooltip');

			await expect(tooltip).toBeVisible();

			await expect(button).toHaveAttribute('aria-describedby', tooltip.id);
		});

		await step('Hide tooltip when focus leaves the host', async () => {
			await userEvent.tab();

			await expect(button).not.toHaveFocus();

			await waitFor(async () => {
				await expect(canvas.queryByRole('tooltip')).not.toBeInTheDocument();
			});
		});
	}
};
