/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideLocationMocks } from '@angular/common/testing';
import { Component, computed, inject, input, output } from '@angular/core';
import { ActivatedRoute, provideRouter, RouterOutlet, type Routes, withDisabledInitialNavigation } from '@angular/router';
import { translateSignal } from '@jsverse/transloco';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import type { MenuItem } from '../../../model';
import { expectedText, storyText } from '../../../story-text';

import { SidebarComponent } from './sidebar.component';

const navigationItems: MenuItem[] = [
	{
		id: 'dashboard',
		label: 'Dashboard',
		route: '/storybook-sidebar/dashboard'
	},
	{
		id: 'projects',
		label: 'Projects',
		route: '/storybook-sidebar/projects'
	},
	{
		id: 'settings',
		label: 'Settings',
		route: '/storybook-sidebar/settings'
	}
];

const actionItems: MenuItem[] = [
	{
		id: 'dashboard',
		label: 'Dashboard'
	},
	{
		id: 'projects',
		label: 'Projects'
	},
	{
		id: 'settings',
		label: 'Settings'
	}
];

const mixedItems: MenuItem[] = [
	...navigationItems,
	{
		id: 'information',
		label: 'Information'
	}
];

const longMenuItems: MenuItem[] = Array.from({ length: 30 }, (_, index) => ({
	id: `item-${index + 1}`,
	label: `Menu item ${index + 1}`
}));

/**
 * Represents a routed page inside the isolated
 * Storybook application.
 */
@Component({
	selector: 'theme-sidebar-story-page',
	template: `
		<p class="fpa-paragraph">
			{{ title() }}
		</p>
	`
})
class SidebarStoryPageComponent {
	private readonly route = inject(ActivatedRoute);

	protected readonly title = translateSignal(this.route.snapshot.data['title'] as string);
}

const storyRoutes: Routes = [
	{
		path: 'storybook-sidebar/dashboard',
		component: SidebarStoryPageComponent,
		data: {
			title: 'storybook.sidebar.dashboardPage'
		}
	},
	{
		path: 'storybook-sidebar/projects',
		component: SidebarStoryPageComponent,
		data: {
			title: 'storybook.sidebar.projectsPage'
		}
	},
	{
		path: 'storybook-sidebar/settings',
		component: SidebarStoryPageComponent,
		data: {
			title: 'storybook.sidebar.settingsPage'
		}
	}
];

/**
 * Storybook host demonstrating sidebar navigation,
 * filtering, action events and isolated routing.
 */
@Component({
	selector: 'theme-sidebar-story-host',
	imports: [SidebarComponent, RouterOutlet],
	template: `
		<div
			style="
				display: flex;
				width: 100%;
				min-width: 0;
			"
		>
			<div [style.width]="width()" [style.height]="height()" style="flex-shrink: 0; max-width: 100%;">
				<theme-sidebar
					[menuItems]="localizedMenuItems()"
					[searchable]="searchable()"
					(menuItemSelected)="menuItemSelected.emit($event)"
				/>
			</div>

			@if (showPageContent()) {
				<section class="fpa-p-2" style="flex: 1; min-width: 0;">
					<h2 class="fpa-h3">
						{{ pageContentLabel() }}
					</h2>

					<router-outlet />
				</section>
			}
		</div>
	`
})
class SidebarStoryHostComponent {
	public readonly menuItems = input<MenuItem[]>([]);

	public readonly searchable = input(false);

	public readonly width = input('16rem');

	public readonly height = input('24rem');

	public readonly showPageContent = input(false);

	public readonly menuItemSelected = output<MenuItem>();

	/** @ignore */
	private readonly text = storyText('sidebar');

	/** @ignore */
	protected readonly pageContentLabel = translateSignal('storybook.sidebar.pageContent');

	/** @ignore */
	protected readonly localizedMenuItems = computed<MenuItem[]>(() =>
		this.menuItems().map((item) => ({
			...item,
			label: this.localizeLabel(item.label)
		}))
	);

	private localizeLabel(label: MenuItem['label']): string {
		const value = typeof label === 'string' ? label : label();

		const numberedItem = /^Menu item (\d+)$/.exec(value);

		if (numberedItem) {
			return `${this.text('Menu item')} ${numberedItem[1]}`;
		}

		return this.text(value);
	}
}

const meta: Meta<SidebarStoryHostComponent> = {
	title: 'Shared UI/Navigation/Sidebar',
	component: SidebarStoryHostComponent,
	tags: ['autodocs'],
	decorators: [
		applicationConfig({
			providers: [provideRouter(storyRoutes, withDisabledInitialNavigation()), provideLocationMocks()]
		})
	],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { SidebarComponent, type MenuItem } from '@application-platform/shared-ui-theme';
\`\`\`

Displays a flat vertical list of navigation links and action buttons.

## Configuration

\`\`\`typescript
protected readonly menuItems: MenuItem[] = [
  { id: 'home', label: 'Home', route: '/home' },
  { id: 'refresh', label: 'Refresh' }
];

protected selectMenuItem(item: MenuItem): void {
  if (item.id === 'refresh') {
    // Refresh application data.
  }
}
\`\`\`

Configure matching Angular Router routes. Items with a route navigate; items without a route emit menuItemSelected. Labels accept strings or signals; icons are optional. Nested children are not rendered by the current sidebar.

Enable searchable to filter menu labels. Width, height and showPageContent are story host settings, not component inputs.

## Accessibility

Use meaningful translated labels and stable IDs. Use links for navigation and buttons for actions.
				`
			},
			source: {
				code: `<theme-sidebar
	[menuItems]="menuItems"
	[searchable]="true"
	(menuItemSelected)="selectMenuItem($event)"
/>`
			}
		}
	},
	args: {
		menuItems: navigationItems,
		searchable: false,
		width: '16rem',
		height: '24rem',
		showPageContent: false,
		menuItemSelected: fn()
	},
	argTypes: {
		menuItems: {
			control: 'object',
			description: 'Collection of navigation links and action items.',
			table: {
				type: {
					summary: 'MenuItem[]',
					detail: `interface MenuItem {
	id: string;
	label: string | Signal<string>;
	icon?: string;
	route?: string;
	children?: MenuItem[];
}`
				},
				category: 'Inputs'
			}
		},
		searchable: {
			control: 'boolean',
			description: 'Displays a search field for filtering menu labels.',
			table: {
				type: {
					summary: 'boolean'
				},
				defaultValue: {
					summary: 'false'
				},
				category: 'Inputs'
			}
		},
		menuItemSelected: {
			control: false,
			description: 'Emits the selected menu item when an action ' + 'without a route is activated.',
			table: {
				type: {
					summary: 'MenuItem'
				},
				category: 'Outputs'
			}
		},
		width: {
			control: 'text',
			description: 'Width of the sidebar container.',
			table: {
				category: 'Storybook Host'
			}
		},
		height: {
			control: 'text',
			description: 'Height of the sidebar container.',
			table: {
				category: 'Storybook Host'
			}
		},
		showPageContent: {
			control: 'boolean',
			description: 'Displays routed content next to the sidebar.',
			table: {
				category: 'Storybook Host'
			}
		}
	}
};

export default meta;

type Story = StoryObj<SidebarStoryHostComponent>;

export const Playground: Story = {};

export const ActionItems: Story = {
	args: {
		menuItems: actionItems,
		menuItemSelected: fn()
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates menu items that trigger actions ' + 'instead of navigating to another route.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals, args }) => {
		const local = expectedText(globals);

		const settings = await canvas.findByRole('button', {
			name: local('Settings', 'Einstellungen')
		});

		await step('Activate an action item', async () => {
			await userEvent.click(settings);

			await expect(args.menuItemSelected).toHaveBeenCalledWith(
				expect.objectContaining({
					id: 'settings',
					label: local('Settings', 'Einstellungen')
				})
			);
		});
	}
};

export const MixedItems: Story = {
	args: {
		menuItems: mixedItems,
		showPageContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Combines routed navigation links and action ' + 'buttons within the same sidebar.'
			}
		}
	}
};

export const Searchable: Story = {
	args: {
		menuItems: actionItems,
		searchable: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates case-insensitive filtering of ' + 'menu items using the search field.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const search = await canvas.findByRole('searchbox', {
			name: local('Search navigation', 'Navigation durchsuchen')
		});

		const dashboardLabel = 'Dashboard';
		const projectsLabel = local('Projects', 'Projekte');
		const settingsLabel = local('Settings', 'Einstellungen');

		await step('Filter the menu items', async () => {
			await userEvent.type(search, 'DASH');

			await expect(
				await canvas.findByRole('button', {
					name: dashboardLabel
				})
			).toBeVisible();

			await expect(
				canvas.queryByRole('button', {
					name: projectsLabel
				})
			).not.toBeInTheDocument();

			await expect(
				canvas.queryByRole('button', {
					name: settingsLabel
				})
			).not.toBeInTheDocument();
		});

		await step('Search without matching items', async () => {
			await userEvent.clear(search);
			await userEvent.type(search, 'xyz123');

			await expect(canvas.queryAllByRole('button')).toHaveLength(0);
		});

		await step('Restore all menu items', async () => {
			await userEvent.clear(search);

			await expect(
				await canvas.findByRole('button', {
					name: dashboardLabel
				})
			).toBeVisible();

			await expect(
				await canvas.findByRole('button', {
					name: projectsLabel
				})
			).toBeVisible();

			await expect(
				await canvas.findByRole('button', {
					name: settingsLabel
				})
			).toBeVisible();
		});
	}
};

export const Empty: Story = {
	args: {
		menuItems: []
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays an empty sidebar without navigation items.'
			}
		}
	}
};

export const LongMenu: Story = {
	args: {
		menuItems: longMenuItems,
		searchable: true,
		height: '20rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates a scrollable navigation list ' + 'with a fixed container height and search field.'
			}
		}
	}
};

export const Routing: Story = {
	args: {
		showPageContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates navigation between pages using ' + 'an isolated Angular Router.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		await step('Navigate to the dashboard', async () => {
			await userEvent.click(
				await canvas.findByRole('link', {
					name: 'Dashboard'
				})
			);

			await expect(await canvas.findByText(local('Welcome to the dashboard.', 'Willkommen im Dashboard.'))).toBeVisible();
		});

		await step('Navigate to the projects page', async () => {
			await userEvent.click(
				await canvas.findByRole('link', {
					name: local('Projects', 'Projekte')
				})
			);

			await expect(await canvas.findByText(local('Manage your projects.', 'Verwalte deine Projekte.'))).toBeVisible();
		});

		await step('Navigate to the settings page', async () => {
			await userEvent.click(
				await canvas.findByRole('link', {
					name: local('Settings', 'Einstellungen')
				})
			);

			await expect(await canvas.findByText(local('Manage your settings.', 'Verwalte deine Einstellungen.'))).toBeVisible();
		});
	}
};

export const KeyboardNavigation: Story = {
	args: {
		menuItems: actionItems,
		menuItemSelected: fn()
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates keyboard navigation and native ' + 'button activation using Tab, Enter and Space.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals, args }) => {
		const local = expectedText(globals);

		const dashboard = await canvas.findByRole('button', {
			name: 'Dashboard'
		});

		const projects = await canvas.findByRole('button', {
			name: local('Projects', 'Projekte')
		});

		const settings = await canvas.findByRole('button', {
			name: local('Settings', 'Einstellungen')
		});

		await step('Navigate using Tab', async () => {
			await userEvent.tab();
			await expect(dashboard).toHaveFocus();

			await userEvent.tab();
			await expect(projects).toHaveFocus();
		});

		await step('Activate an item using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(args.menuItemSelected).toHaveBeenLastCalledWith(
				expect.objectContaining({
					id: 'projects'
				})
			);
		});

		await step('Activate an item using Space', async () => {
			await userEvent.tab();
			await expect(settings).toHaveFocus();

			await userEvent.keyboard(' ');

			await expect(args.menuItemSelected).toHaveBeenLastCalledWith(
				expect.objectContaining({
					id: 'settings'
				})
			);
		});
	}
};
