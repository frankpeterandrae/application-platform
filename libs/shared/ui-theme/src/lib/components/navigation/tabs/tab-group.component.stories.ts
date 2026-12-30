/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';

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

const narrowTabs: TabExample[] = [
	...defaultTabs,
	{
		id: 'history',
		label: 'History',
		content: 'Project change history.'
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
			@if (showHeading()) {
				<h2 class="fpa-h3" [id]="headingId">
					{{ text('Project settings') }}
				</h2>
			}

			<theme-tab-group
				[ariaLabel]="showHeading() ? undefined : text('Project navigation')"
				[ariaLabelledBy]="showHeading() ? headingId : undefined"
			>
				@for (tab of tabs(); track tab.id) {
					<theme-tab [label]="text(tab.label)">
						<section>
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
	private static nextId = 0;

	protected readonly headingId = `storybook-tabs-heading-${TabsStoryHostComponent.nextId++}`;

	public readonly tabs = input<TabExample[]>([]);

	public readonly maxWidth = input('48rem');

	public readonly richContent = input(false);

	public readonly showHeading = input(false);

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
import { TabGroupComponent, TabComponent } from '@application-platform/shared-ui-theme';
\`\`\`

Manages projected tabs and their active state. Import both components.

## Usage

Project theme-tab elements directly into theme-tab-group.
Each tab requires a label and supports arbitrary Angular content.

The first tab is activated when no tab is active.
The group maintains exactly one active tab whenever tabs are available.

The active signal belongs to TabComponent.
The group does not expose a selected-index input or change output.

## Responsive behavior

Tabs remain in a single horizontal row.

When the available width is insufficient, scroll buttons appear
depending on the current scroll position.

Scrolling does not change the selected tab.
Selecting a tab automatically brings it into view.

The active indicator follows the selected tab and adapts to its width.

## Accessibility

Provide an accessible name using ariaLabel or ariaLabelledBy.
Prefer ariaLabelledBy when a visible heading is available.

Each tab is associated with its corresponding panel.
Inactive panels remain in the DOM and are hidden.

| Key | Action |
| --- | --- |
| Tab | Move between focusable controls and the active panel |
| ArrowRight | Activate the next tab |
| ArrowLeft | Activate the previous tab |
| Home | Activate the first tab |
| End | Activate the last tab |
| Enter / Space | Activate the focused tab |

Animations respect the user's reduced-motion preference.

## Storybook controls

The tabs, maxWidth, richContent and showHeading controls belong
to the demonstration host.
				`
			},
			source: {
				code: `<theme-tab-group ariaLabel="Project navigation">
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
		richContent: false,
		showHeading: false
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
		},
		showHeading: {
			control: 'boolean',
			description: 'Uses a visible heading to provide the accessible name of the tab list.',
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
				story: 'Demonstrates horizontal scrolling and navigation buttons when the tabs exceed the available width.'
			}
		}
	}
};

export const LongLabels: Story = {
	args: {
		tabs: longLabelTabs,
		maxWidth: '36rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates long translated labels and an active indicator that adapts to different tab widths.'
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
		tabs: narrowTabs,
		maxWidth: '20rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates tab navigation and horizontal scrolling inside a narrow container.'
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

		const tablist = await canvas.findByRole('tablist', {
			name: local('Project navigation', 'Projektnavigation')
		});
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

			await expect(
				await canvas.findByRole('tabpanel', {
					name: local('Overview', 'Übersicht')
				})
			).toHaveTextContent(local('General information about the project.', 'Allgemeine Informationen zum Projekt.'));
		});

		await step('Select the details tab', async () => {
			await userEvent.click(details);

			await expect(details).toHaveAttribute('aria-selected', 'true');

			await expect(overview).toHaveAttribute('aria-selected', 'false');

			await expect(
				await canvas.findByRole('tabpanel', {
					name: 'Details'
				})
			).toHaveTextContent(local('Additional project information and details.', 'Zusätzliche Projektinformationen und Details.'));

			await expect(canvas.getAllByRole('tabpanel')).toHaveLength(1);
		});

		await step('Select the settings tab', async () => {
			await userEvent.click(settings);

			await expect(settings).toHaveAttribute('aria-selected', 'true');

			await expect(
				await canvas.findByRole('tabpanel', {
					name: local('Settings', 'Einstellungen')
				})
			).toHaveTextContent(local('Configure your project preferences.', 'Konfiguriere deine Projekteinstellungen.'));
		});

		await step('Verify the indicator matches the selected tab', async () => {
			const indicator = tablist.querySelector('.tab-indicator');

			await expect(indicator).not.toBeNull();

			if (!indicator) {
				return;
			}

			await waitFor(async () => {
				const indicatorRect = indicator.getBoundingClientRect();
				const tabRect = settings.getBoundingClientRect();

				await expect(Math.abs(indicatorRect.left - tabRect.left)).toBeLessThan(1.5);

				await expect(Math.abs(indicatorRect.width - tabRect.width)).toBeLessThan(1.5);
			});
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

export const AccessibleLabel: Story = {
	args: {
		showHeading: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates how a visible heading provides the accessible name of the tab list using aria-labelledby.'
			}
		}
	},
	play: async ({ canvas, globals, step }) => {
		const local = expectedText(globals);
		const label = local('Project settings', 'Projekteinstellungen');

		await step('Verify the visible heading labels the tab list', async () => {
			const heading = await canvas.findByRole('heading', {
				name: label
			});

			const tablist = await canvas.findByRole('tablist', {
				name: label
			});

			await expect(tablist).toHaveAttribute('aria-labelledby', heading.id);
			await expect(tablist).not.toHaveAttribute('aria-label');
		});
	}
};

export const ScrollNavigation: Story = {
	args: {
		tabs: manyTabs,
		maxWidth: '24rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Verifies horizontal scrolling, scroll button visibility and preservation of the active tab.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const leftLabel = local('Scroll tabs to the left', 'Tabs nach links scrollen');

		const rightLabel = local('Scroll tabs to the right', 'Tabs nach rechts scrollen');

		const overview = await canvas.findByRole('tab', {
			name: local('Overview', 'Übersicht')
		});

		const lastTab = await canvas.findByRole('tab', {
			name: local('Permissions', 'Berechtigungen')
		});

		await step('Verify the initial scroll position', async () => {
			await expect(await canvas.findByRole('button', { name: rightLabel })).toBeVisible();

			await expect(canvas.queryByRole('button', { name: leftLabel })).toBeNull();

			await expect(overview).toHaveAttribute('aria-selected', 'true');
		});

		await step('Scroll to the right without changing the selection', async () => {
			const rightButton = canvas.getByRole('button', {
				name: rightLabel
			});

			await userEvent.click(rightButton);

			await waitFor(async () => {
				await expect(canvas.getByRole('button', { name: leftLabel })).toBeVisible();

				await expect(rightButton).toBeVisible();
			});

			await expect(overview).toHaveAttribute('aria-selected', 'true');
		});

		await step('Scroll back to the beginning', async () => {
			const leftButton = canvas.getByRole('button', {
				name: leftLabel
			});

			await userEvent.click(leftButton);

			await waitFor(async () => {
				await expect(canvas.queryByRole('button', { name: leftLabel })).toBeNull();

				await expect(canvas.getByRole('button', { name: rightLabel })).toHaveFocus();
			});

			await expect(overview).toHaveAttribute('aria-selected', 'true');
		});

		await step('Automatically scroll to the last tab', async () => {
			await userEvent.click(overview);
			await userEvent.keyboard('{End}');

			await expect(lastTab).toHaveFocus();
			await expect(lastTab).toHaveAttribute('aria-selected', 'true');

			await waitFor(async () => {
				await expect(canvas.queryByRole('button', { name: rightLabel })).toBeNull();

				await expect(canvas.getByRole('button', { name: leftLabel })).toBeVisible();
			});
		});

		await step('Automatically scroll back to the first tab', async () => {
			await userEvent.keyboard('{Home}');

			await expect(overview).toHaveFocus();
			await expect(overview).toHaveAttribute('aria-selected', 'true');

			await waitFor(async () => {
				await expect(canvas.queryByRole('button', { name: leftLabel })).toBeNull();

				await expect(canvas.getByRole('button', { name: rightLabel })).toBeVisible();
			});
		});
	}
};
