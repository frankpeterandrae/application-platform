/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideLocationMocks } from '@angular/common/testing';
import { Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, provideRouter, RouterOutlet, type Routes, withDisabledInitialNavigation } from '@angular/router';
import { translateSignal } from '@jsverse/transloco';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

import type { MenuItem } from '../../../model';
import { expectedText, storyText } from '../../../story-text';
import { LanguageToggleComponent } from '../../controls/language-toggle/language-toggle.component';

import { TopNavbarComponent } from './top-navbar.component';

const navigationItems: MenuItem[] = [
	{
		id: 'home',
		label: 'Home',
		route: '/storybook-top-navbar/home'
	},
	{
		id: 'services',
		label: 'Services',
		route: '/storybook-top-navbar/about/services'
	},
	{
		id: 'contact',
		label: 'Contact',
		route: '/storybook-top-navbar/about/contact'
	}
];

const dropdownItems: MenuItem[] = [
	{
		id: 'home',
		label: 'Home',
		route: '/storybook-top-navbar/home'
	},
	{
		id: 'about',
		label: 'About',
		route: '/storybook-top-navbar/about',
		children: [
			{
				id: 'services',
				label: 'Services',
				route: '/storybook-top-navbar/about/services'
			},
			{
				id: 'contact',
				label: 'Contact',
				route: '/storybook-top-navbar/about/contact'
			}
		]
	}
];

/**
 * Represents a routed page inside the isolated Storybook application.
 */
@Component({
	selector: 'theme-top-navbar-story-page',
	template: `
		<p class="fpa-paragraph">
			{{ title() }}
		</p>
	`
})
class TopNavbarStoryPageComponent {
	private readonly route = inject(ActivatedRoute);

	protected readonly title = translateSignal(this.route.snapshot.data['title'] as string);
}

const storyRoutes: Routes = [
	{
		path: 'storybook-top-navbar/home',
		component: TopNavbarStoryPageComponent,
		data: {
			title: 'storybook.header.homePage'
		}
	},
	{
		path: 'storybook-top-navbar/about/services',
		component: TopNavbarStoryPageComponent,
		data: {
			title: 'storybook.header.servicesPage'
		}
	},
	{
		path: 'storybook-top-navbar/about/contact',
		component: TopNavbarStoryPageComponent,
		data: {
			title: 'storybook.header.contactPage'
		}
	}
];

/**
 * Storybook host demonstrating navigation, dropdowns,
 * projected controls and isolated routing.
 */
@Component({
	selector: 'theme-top-navbar-story-host',
	imports: [TopNavbarComponent, LanguageToggleComponent, RouterOutlet],
	template: `
		<div class="fpa-flex fpa-flex-column" [style.max-width]="maxWidth()">
			<theme-topnavbar [menuItems]="localizedMenuItems()">
				@if (showLanguageToggle()) {
					<theme-language-toggle class="fpa-m-1" />
				}
			</theme-topnavbar>

			@if (showPageContent()) {
				<section class="fpa-p-2" style="min-height: 12rem;">
					<h2 class="fpa-h3">
						{{ pageContentLabel() }}
					</h2>

					<router-outlet />
				</section>
			}
		</div>
	`
})
class TopNavbarStoryHostComponent {
	public readonly menuItems = input<MenuItem[]>([]);

	public readonly showLanguageToggle = input(false);

	public readonly showPageContent = input(false);

	public readonly maxWidth = input('100%');

	/** @ignore */
	private readonly text = storyText('header');

	/** @ignore */
	protected readonly pageContentLabel = translateSignal('storybook.header.pageContent');

	/** @ignore */
	protected readonly localizedMenuItems = computed(() => this.localizeMenuItems(this.menuItems()));

	/**
	 * Translates menu labels recursively while preserving
	 * identifiers, routes and other navigation properties.
	 */
	private localizeMenuItems(items: MenuItem[]): MenuItem[] {
		return items.map((item) => {
			const label = typeof item.label === 'string' ? item.label : item.label();

			return {
				...item,
				label: this.text(label),
				children: item.children ? this.localizeMenuItems(item.children) : undefined
			};
		});
	}
}

const meta: Meta<TopNavbarStoryHostComponent> = {
	title: 'Shared UI/Navigation/Top Navbar',
	component: TopNavbarStoryHostComponent,
	tags: ['autodocs'],
	decorators: [
		applicationConfig({
			providers: [provideRouter(storyRoutes, withDisabledInitialNavigation()), provideLocationMocks()]
		})
	],
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { TopNavbarComponent, LanguageToggleComponent, type MenuItem } from '@application-platform/shared-ui-theme';
\`\`\`

Displays horizontal route navigation and dropdown menus with projected controls.

## Configuration

\`\`\`typescript
protected readonly menuItems: MenuItem[] = [
  { id: 'home', label: 'Home', route: '/home' },
  { id: 'about', label: 'About', children: [
    { id: 'contact', label: 'Contact', route: '/contact' }
  ] }
];
\`\`\`

Configure matching Angular Router routes. Items accept optional icons and reactive labels. Child routes can activate their parent navigation item. Use stable IDs and translated labels.

Project additional controls such as theme-language-toggle; import the projected component separately. HeaderComponent already embeds TopNavbarComponent, so do not add a second primary navigation bar unnecessarily.

## Accessibility and layout

Use descriptive link and dropdown labels. Dropdown buttons support native keyboard activation. Test narrow layouts; the current implementation is not a complete responsive navigation system. showLanguageToggle, showPageContent and maxWidth are Storybook-only controls.
				`
			},
			source: {
				code: `<theme-topnavbar [menuItems]="menuItems">
	<theme-language-toggle />
</theme-topnavbar>`
			}
		}
	},
	args: {
		menuItems: navigationItems,
		showLanguageToggle: false,
		showPageContent: false,
		maxWidth: '100%'
	},
	argTypes: {
		menuItems: {
			control: 'object',
			description: 'Collection of navigation items with optional nested items.',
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
		showLanguageToggle: {
			control: 'boolean',
			description: 'Projects a language toggle into the navigation bar.',
			table: {
				category: 'Storybook Host'
			}
		},
		showPageContent: {
			control: 'boolean',
			description: 'Displays routed content below the navigation bar.',
			table: {
				category: 'Storybook Host'
			}
		},
		maxWidth: {
			control: 'text',
			description: 'Maximum width of the navigation container.',
			table: {
				category: 'Storybook Host'
			}
		}
	}
};

export default meta;

type Story = StoryObj<TopNavbarStoryHostComponent>;

export const Playground: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Displays a horizontal navigation bar with ' + 'configurable navigation items.'
			}
		}
	}
};

export const Empty: Story = {
	args: {
		menuItems: []
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays the navigation bar without menu items.'
			}
		}
	}
};

export const WithDropdown: Story = {
	args: {
		menuItems: dropdownItems,
		showPageContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates hierarchical navigation using ' + 'a dropdown containing navigation links.'
			}
		}
	}
};

export const WithLanguageToggle: Story = {
	args: {
		showLanguageToggle: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates content projection by placing ' + 'a LanguageToggleComponent inside the navigation bar.'
			}
		}
	}
};

export const Routing: Story = {
	args: {
		menuItems: dropdownItems,
		showPageContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates routing through dropdown links ' + 'and highlights the active parent navigation item.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const home = await canvas.findByRole('link', {
			name: local('Home', 'Startseite')
		});

		const dropdown = await canvas.findByRole('button', {
			name: local('About', 'Über uns')
		});

		await step('Navigate to the home page', async () => {
			await userEvent.click(home);

			await expect(await canvas.findByText(local('Welcome to the home page.', 'Willkommen auf der Startseite.'))).toBeVisible();

			await expect(home).toHaveClass('link-active');
		});

		await step('Open the dropdown', async () => {
			await userEvent.click(dropdown);

			await expect(dropdown).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Navigate to a child route', async () => {
			await userEvent.click(
				await canvas.findByRole('link', {
					name: local('Services', 'Dienstleistungen')
				})
			);

			await expect(
				await canvas.findByText(local('Welcome to the services page.', 'Willkommen auf der Dienstleistungsseite.'))
			).toBeVisible();

			await expect(dropdown).toHaveAttribute('aria-expanded', 'false');

			await expect(dropdown).toHaveClass('link-active');

			await expect(home).not.toHaveClass('link-active');
		});
	}
};

export const KeyboardNavigation: Story = {
	args: {
		menuItems: dropdownItems,
		showPageContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates native keyboard activation ' + 'of dropdown buttons using Enter and Space.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const home = await canvas.findByRole('link', {
			name: local('Home', 'Startseite')
		});

		const dropdown = await canvas.findByRole('button', {
			name: local('About', 'Über uns')
		});

		await step('Navigate to the dropdown using Tab', async () => {
			await userEvent.tab();
			await expect(home).toHaveFocus();

			await userEvent.tab();
			await expect(dropdown).toHaveFocus();
		});

		await step('Open the dropdown using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(dropdown).toHaveAttribute('aria-expanded', 'true');

			await expect(
				await canvas.findByRole('link', {
					name: local('Services', 'Dienstleistungen')
				})
			).toBeVisible();
		});

		await step('Close the dropdown using Space', async () => {
			await userEvent.keyboard(' ');

			await expect(dropdown).toHaveAttribute('aria-expanded', 'false');

			await waitFor(async () => {
				await expect(
					canvas.queryByRole('link', {
						name: local('Services', 'Dienstleistungen')
					})
				).not.toBeInTheDocument();
			});
		});
	}
};

export const NarrowLayout: Story = {
	args: {
		menuItems: dropdownItems,
		showLanguageToggle: true,
		showPageContent: true,
		maxWidth: '20rem'
	},
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates the current navigation layout ' +
					'within a narrow container. Responsive navigation ' +
					'is subject to a future component redesign.'
			}
		}
	}
};
