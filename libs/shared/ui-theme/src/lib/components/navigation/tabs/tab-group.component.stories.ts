/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { TabGroupComponent } from './tab-group.component';
import { TabComponent } from './tab.component';

interface TabExample {
	id: string;
	label: string;
	content: string;
}

const defaultTabs: TabExample[] = [
	{
		id: 'overview',
		label: 'Overview',
		content: 'General information about the project.'
	},
	{
		id: 'details',
		label: 'Details',
		content: 'Additional project information and details.'
	},
	{
		id: 'settings',
		label: 'Settings',
		content: 'Configure your project preferences.'
	}
];

const manyTabs: TabExample[] = [
	...defaultTabs,
	...['Information', 'History', 'Statistics', 'Documents', 'Permissions'].map((label) => ({
		id: label.toLowerCase(),
		label,
		content: label
	}))
];

const longLabelTabs: TabExample[] = [
	{
		...defaultTabs[0],
		label: 'General project information'
	},
	{
		...defaultTabs[1],
		label: 'Detailed project configuration'
	},
	{
		...defaultTabs[2],
		label: 'Advanced application settings'
	}
];

/**
 * Storybook host demonstrating projected tabs
 * and different types of tab content.
 */
@Component({
	selector: 'theme-tabs-story-host',
	imports: [TabGroupComponent, TabComponent, TranslocoPipe],
	template: `
		<div [style.max-width]="maxWidth()">
			<theme-tab-group>
				@for (tab of tabs(); track tab.id) {
					<theme-tab [label]="text(tab.label)">
						<section class="fpa-p-2">
							<h2 class="fpa-h3">
								{{ text(tab.label) }}
							</h2>

							<p class="fpa-paragraph">
								{{ text(tab.content) }}
							</p>

							@if (richContent() && tab.id === 'overview') {
								<h3 class="fpa-h4">
									{{ 'storybook.tabs.features' | transloco }}
								</h3>

								<ul>
									<li>
										{{ 'storybook.tabs.themeSupport' | transloco }}
									</li>
									<li>
										{{ 'storybook.tabs.languageSwitching' | transloco }}
									</li>
									<li>
										{{ 'storybook.tabs.accessibleComponents' | transloco }}
									</li>
								</ul>
							}
						</section>
					</theme-tab>
				}
			</theme-tab-group>
		</div>
	`
})
class TabsStoryHostComponent {
	public readonly tabs = input<TabExample[]>([]);

	public readonly maxWidth = input('48rem');

	public readonly richContent = input(false);

	/** @ignore */
	protected readonly text = storyText('tabs');
}

const meta: Meta<TabsStoryHostComponent> = {
	title: 'Shared UI/Navigation/Tabs',
	component: TabsStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { TabGroupComponent, TabComponent } from '@application-platform/shared/ui-theme';
\`\`\`

Manages projected tabs and their active state. Import both components.

## Usage

Project theme-tab elements directly into theme-tab-group. Each tab requires a label and can contain arbitrary Angular content. The first tab is activated when none is active; the group maintains one active tab when tabs exist.

The active signal belongs to TabComponent; it is not an input or two-way model. The group has no public selected-index input or change output.

## Accessibility

Use meaningful translated tab labels. ArrowLeft and ArrowRight move between tabs and activate them; Home and End select the first and last tab. Space activates the focused tab. Keep projected controls accessible and avoid using tabs as a replacement for route navigation.

The tabs, maxWidth and richContent controls are demonstration-host settings.
				`
			},
			source: {
				code: `<theme-tab-group>
	<theme-tab label="Overview">
		<p>Overview content</p>
	</theme-tab>

	<theme-tab label="Details">
		<p>Details content</p>
	</theme-tab>

	<theme-tab label="Settings">
		<p>Settings content</p>
	</theme-tab>
</theme-tab-group>`
			}
		}
	},
	args: {
		tabs: defaultTabs,
		maxWidth: '48rem',
		richContent: false
	},
	argTypes: {
		tabs: {
			control: 'object',
			description: 'Collection of example tabs rendered through ' + 'content projection.',
			table: {
				type: {
					summary: 'TabExample[]',
					detail: `interface TabExample {
	id: string;
	label: string;
	content: string;
}`
				},
				category: 'Storybook Host'
			}
		},
		maxWidth: {
			control: 'text',
			description: 'Maximum width of the tab group container.',
			table: {
				category: 'Storybook Host'
			}
		},
		richContent: {
			control: 'boolean',
			description: 'Displays additional structured HTML content ' + 'inside the overview tab.',
			table: {
				category: 'Storybook Host'
			}
		}
	}
};

export default meta;

type Story = StoryObj<TabsStoryHostComponent>;

export const Playground: Story = {};

export const SingleTab: Story = {
	args: {
		tabs: [defaultTabs[0]]
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays a tab group containing only one tab.'
			}
		}
	}
};

export const Empty: Story = {
	args: {
		tabs: []
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates the current behavior when no tabs ' + 'are projected into the tab group.'
			}
		}
	}
};

export const ManyTabs: Story = {
	args: {
		tabs: manyTabs,
		maxWidth: '32rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates a large number of tabs and ' + 'wrapping within the available container width.'
			}
		}
	}
};

export const LongLabels: Story = {
	args: {
		tabs: longLabelTabs
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates tabs with longer labels, including ' + 'localized text that requires additional space.'
			}
		}
	}
};

export const RichContent: Story = {
	args: {
		richContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates content projection with headings, ' + 'paragraphs and lists inside a tab panel.'
			}
		}
	}
};

export const NarrowLayout: Story = {
	args: {
		maxWidth: '16rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates tab wrapping and content layout ' + 'within a narrow container.'
			}
		}
	}
};

export const TabSelection: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Verifies that selecting a tab updates the ' + 'active header and displays the corresponding panel.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const tablist = await canvas.findByRole('tablist');
		const controls = within(tablist);

		const overview = await controls.findByRole('tab', {
			name: local('Overview', 'Übersicht')
		});

		const details = await controls.findByRole('tab', {
			name: 'Details'
		});

		const settings = await controls.findByRole('tab', {
			name: local('Settings', 'Einstellungen')
		});

		await step('Verify the initial tab panel', async () => {
			await expect(overview).toHaveAttribute('aria-selected', 'true');

			await expect(await canvas.findByRole('tabpanel')).toHaveTextContent(
				local('General information about the project.', 'Allgemeine Informationen zum Projekt.')
			);
		});

		await step('Select the details tab', async () => {
			await userEvent.click(details);

			await expect(details).toHaveAttribute('aria-selected', 'true');

			await expect(overview).toHaveAttribute('aria-selected', 'false');

			await expect(await canvas.findByRole('tabpanel')).toHaveTextContent(
				local('Additional project information and details.', 'Zusätzliche Projektinformationen und Details.')
			);

			await expect(canvas.getAllByRole('tabpanel')).toHaveLength(1);
		});

		await step('Select the settings tab', async () => {
			await userEvent.click(settings);

			await expect(settings).toHaveAttribute('aria-selected', 'true');

			await expect(await canvas.findByRole('tabpanel')).toHaveTextContent(
				local('Configure your project preferences.', 'Konfiguriere deine Projekteinstellungen.')
			);
		});
	}
};

export const KeyboardNavigation: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates automatic tab activation and ' + 'roving tabindex using arrow keys, Home and End.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const tablist = await canvas.findByRole('tablist');
		const controls = within(tablist);

		const overview = await controls.findByRole('tab', {
			name: local('Overview', 'Übersicht')
		});

		const details = await controls.findByRole('tab', {
			name: 'Details'
		});

		const settings = await controls.findByRole('tab', {
			name: local('Settings', 'Einstellungen')
		});

		await step('Focus the active tab using Tab', async () => {
			await userEvent.tab();

			await expect(overview).toHaveFocus();
			await expect(overview).toHaveAttribute('tabindex', '0');
			await expect(details).toHaveAttribute('tabindex', '-1');
		});

		await step('Navigate to the next tab', async () => {
			await userEvent.keyboard('{ArrowRight}');

			await expect(details).toHaveFocus();
			await expect(details).toHaveAttribute('aria-selected', 'true');
			await expect(details).toHaveAttribute('tabindex', '0');
			await expect(overview).toHaveAttribute('tabindex', '-1');
		});

		await step('Navigate to the last tab using End', async () => {
			await userEvent.keyboard('{End}');

			await expect(settings).toHaveFocus();
			await expect(settings).toHaveAttribute('aria-selected', 'true');
		});

		await step('Wrap around to the first tab', async () => {
			await userEvent.keyboard('{ArrowRight}');

			await expect(overview).toHaveFocus();
		});

		await step('Wrap around to the last tab', async () => {
			await userEvent.keyboard('{ArrowLeft}');

			await expect(settings).toHaveFocus();
		});

		await step('Return to the first tab using Home', async () => {
			await userEvent.keyboard('{Home}');

			await expect(overview).toHaveFocus();
			await expect(overview).toHaveAttribute('aria-selected', 'true');

			await expect(await canvas.findByRole('tabpanel')).toHaveTextContent(
				local('General information about the project.', 'Allgemeine Informationen zum Projekt.')
			);
		});
	}
};
