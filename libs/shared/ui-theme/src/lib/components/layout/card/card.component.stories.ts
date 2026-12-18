/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TranslocoPipe } from '@jsverse/transloco';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';

import { expectedText } from '../../../story-text';

import { CardComponent } from './card.component';

const meta: Meta<CardComponent> = {
	title: 'Shared UI/Layout/Card',
	component: CardComponent,
	tags: ['autodocs'],
	decorators: [
		moduleMetadata({
			imports: [TranslocoPipe]
		})
	],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { CardComponent } from '@application-platform/shared/ui-theme';
\`\`\`

Groups related content using the active theme's surface colors.

## Usage

\`\`\`html
<theme-card>
  <h2 class="fpa-h3">Project details</h2>
  <p class="fpa-paragraph">Project information</p>
</theme-card>
\`\`\`

Set [inverted]="true" to use the raised surface. Content is projected; headings, forms and interactive controls remain the responsibility of the consuming component.

## Accessibility

Use appropriate heading levels and native interactive elements inside the card. The card itself is not an interactive control.
				`
			}
		}
	},
	args: {
		inverted: false
	},
	argTypes: {
		inverted: {
			control: 'boolean',
			description: 'Uses the raised surface color instead of the standard surface color.',
			table: {
				type: {
					summary: 'boolean'
				},
				defaultValue: {
					summary: 'false'
				}
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<theme-card [inverted]="inverted">
				<h2 class="fpa-h3">
					{{ 'storybook.card.standardTitle' | transloco }}
				</h2>

				<p class="fpa-paragraph">
					{{ 'storybook.card.standardDescription' | transloco }}
				</p>
			</theme-card>
		`
	})
};

export default meta;

type Story = StoryObj<CardComponent>;

export const Playground: Story = {};

export const Inverted: Story = {
	args: {
		inverted: true
	},
	parameters: {
		docs: {
			description: {
				story:
					'Uses the raised surface color of the active theme. ' +
					'This variant provides visual separation from surrounding content.'
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<theme-card [inverted]="inverted">
				<h2 class="fpa-h3">
					{{ 'storybook.card.invertedTitle' | transloco }}
				</h2>

				<p class="fpa-paragraph">
					{{ 'storybook.card.invertedDescription' | transloco }}
				</p>
			</theme-card>
		`
	})
};

export const MixedContent: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates content projection using headings, ' + 'paragraphs and unordered lists.'
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<theme-card [inverted]="inverted">
				<h2 class="fpa-h3">
					{{ 'storybook.card.projectOverview' | transloco }}
				</h2>

				<p class="fpa-paragraph">
					{{ 'storybook.card.projectDescription' | transloco }}
				</p>

				<h3 class="fpa-h4">
					{{ 'storybook.card.availableFeatures' | transloco }}
				</h3>

				<ul class="fpa-paragraph">
					<li>
						{{ 'storybook.card.themeSupport' | transloco }}
					</li>
					<li>
						{{ 'storybook.card.languageSwitching' | transloco }}
					</li>
					<li>
						{{ 'storybook.card.accessibleComponents' | transloco }}
					</li>
					<li>
						{{ 'storybook.card.responsiveLayouts' | transloco }}
					</li>
				</ul>

				<p class="fpa-paragraph">
					{{ 'storybook.card.mixedDescription' | transloco }}
				</p>
			</theme-card>
		`
	})
};

export const InteractiveContent: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates that projected interactive elements remain ' +
					'operable inside a card. Interactive behavior belongs ' +
					'to the projected content, not to the card itself.'
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<theme-card [inverted]="inverted">
				<h2 class="fpa-h3">
					{{ 'storybook.card.projectDetails' | transloco }}
				</h2>

				<p class="fpa-paragraph">
					{{ 'storybook.card.projectDetailsDescription' | transloco }}
				</p>

				<details>
					<summary>
						{{ 'storybook.card.moreInformation' | transloco }}
					</summary>

					<p class="fpa-paragraph fpa-mt-1">
						{{ 'storybook.card.interactiveDescription' | transloco }}
					</p>
				</details>
			</theme-card>
		`
	}),
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const summary = await canvas.findByText(local('More information', 'Weitere Informationen'));

		const content = await canvas.findByText(
			local('The card supports interactive projected content.', 'Die Karte unterstützt interaktive projizierte Inhalte.')
		);

		await step('Verify the initial collapsed state', async () => {
			await expect(content).not.toBeVisible();
		});

		await step('Expand the projected content', async () => {
			await userEvent.click(summary);

			await expect(content).toBeVisible();
		});

		await step('Collapse the projected content', async () => {
			await userEvent.click(summary);

			await expect(content).not.toBeVisible();
		});
	}
};
