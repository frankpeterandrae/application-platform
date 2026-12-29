/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideLocationMocks } from '@angular/common/testing';
import { Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, provideRouter, RouterOutlet, type Routes, withDisabledInitialNavigation } from '@angular/router';
import { translateSignal } from '@jsverse/transloco';
import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';

import type { MenuItem, TopNavbarItem } from '../../../model';
import { expectedText, storyText } from '../../../story-text';
import { LanguageToggleComponent } from '../../controls/language-toggle/language-toggle.component';

import { HeaderComponent } from './header.component';

const navigationItems: TopNavbarItem[] = [
	{
		id: 'home',
		label: 'Home',
		route: '/storybook-header/home'
	},
	{
		id: 'services',
		label: 'Services',
		route: '/storybook-header/services'
	},
	{
		id: 'contact',
		label: 'Contact',
		route: '/storybook-header/contact'
	}
];

const nestedNavigationItems: TopNavbarItem[] = [
	{
		id: 'home',
		label: 'Home',
		route: '/storybook-header/home'
	},
	{
		id: 'about',
		label: 'About',
		route: '/storybook-header/about',
		children: [
			{
				id: 'services',
				label: 'Services',
				route: '/storybook-header/services'
			},
			{
				id: 'contact',
				label: 'Contact',
				route: '/storybook-header/contact'
			}
		]
	}
];

/**
 * Represents a routed page inside the isolated Storybook application.
 */
@Component({
	selector: 'theme-header-story-page',
	template: `
		<p class="fpa-paragraph">
			{{ title() }}
		</p>
	`
})
class HeaderStoryPageComponent {
	private readonly route = inject(ActivatedRoute);

	protected readonly title = translateSignal(this.route.snapshot.data['title'] as string);
}

const storyRoutes: Routes = [
	{
		path: 'storybook-header/home',
		component: HeaderStoryPageComponent,
		data: {
			title: 'storybook.header.homePage'
		}
	},
	{
		path: 'storybook-header/services',
		component: HeaderStoryPageComponent,
		data: {
			title: 'storybook.header.servicesPage'
		}
	},
	{
		path: 'storybook-header/contact',
		component: HeaderStoryPageComponent,
		data: {
			title: 'storybook.header.contactPage'
		}
	}
];

/**
 * Storybook host demonstrating application navigation,
 * projected controls and isolated routing.
 */
@Component({
	selector: 'theme-header-story-host',
	imports: [HeaderComponent, LanguageToggleComponent, RouterOutlet],
	template: `
		<div class="fpa-flex fpa-flex-column">
			<theme-header [menuItems]="localizedMenuItems()">
				@if (showLanguageToggle()) {
					<theme-language-toggle class="fpa-m-1" />
				}
			</theme-header>

			@if (showPageContent()) {
				<section class="fpa-p-2">
					<h2 class="fpa-h3">
						{{ pageContentLabel() }}
					</h2>

					<router-outlet />
				</section>
			}
		</div>
	`
})
class HeaderStoryHostComponent {
	public readonly menuItems = input<TopNavbarItem[]>([]);

	public readonly showLanguageToggle = input(false);

	public readonly showPageContent = input(false);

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
	private localizeMenuItems<T extends MenuItem>(items: readonly T[]): T[] {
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

const meta: Meta<HeaderStoryHostComponent> = {
	title: 'Shared UI/Layout/Header',
	component: HeaderStoryHostComponent,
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
import {
    HeaderComponent,
    LanguageToggleComponent,
    type TopNavbarItem
} from '@application-platform/shared-ui-theme';
\`\`\`

Displays application navigation through TopNavbarComponent and supports projected controls.

## Navigation configuration

\`\`\`typescript
protected readonly menuItems: TopNavbarItem[] = [
  { id: 'home', label: 'Home', route: '/home' },
  { id: 'about', label: 'About', children: [
    { id: 'contact', label: 'Contact', route: '/contact' }
  ] }
];
\`\`\`

Configure matching Angular Router routes in the application. Use stable IDs and translated labels (strings or signals). Import LanguageToggleComponent if projecting a language switch; configure its translation service as described in its documentation.

## Responsive navigation

HeaderComponent delegates navigation rendering and responsive item
distribution to TopNavbarComponent.

Top-level navigation entries support automatic, preferred and permanent
overflow placement.

Below a viewport width of 40rem, all navigation entries are displayed
inside a single burger menu.

Projected controls remain outside the overflow menu.

See the Top Navbar documentation for placement configuration,
keyboard interaction and focus management.

## Accessibility

Provide meaningful navigation labels and keyboard-accessible projected
controls.

The showLanguageToggle and showPageContent controls belong to the
Storybook host.
				`
			},
			source: {
				code: `<theme-header [menuItems]="menuItems">
	<theme-language-toggle />
</theme-header>`
			}
		}
	},
	args: {
		menuItems: navigationItems,
		showLanguageToggle: false,
		showPageContent: false
	},
	argTypes: {
		menuItems: {
			control: 'object',
			description: 'Collection of navigation items, including optional nested items.',
			table: {
				type: {
					summary: 'readonly TopNavbarItem[]',
					detail: `interface TopNavbarItem extends MenuItem {
	readonly placement?: 'auto' | 'preferred' | 'overflow';
}

interface MenuItem {
	id: string;
	label: string | Signal<string>;
	icon?: string;
	route?: string;
	children?: MenuItem[];
}`
				},
				defaultValue: {
					summary: '[]'
				},
				category: 'Inputs'
			}
		},
		showLanguageToggle: {
			control: 'boolean',
			description: 'Projects a language toggle into the header.',
			table: {
				category: 'Storybook Host'
			}
		},
		showPageContent: {
			control: 'boolean',
			description: 'Displays the routed page content below the header.',
			table: {
				category: 'Storybook Host'
			}
		}
	}
};

export default meta;

type Story = StoryObj<HeaderStoryHostComponent>;

export const Playground: Story = {};

export const Empty: Story = {
	args: {
		menuItems: []
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays the header without navigation items.'
			}
		}
	}
};

export const WithDropdown: Story = {
	args: {
		menuItems: nestedNavigationItems,
		showPageContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates hierarchical navigation using nested menu items.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const body = within(canvasElement.ownerDocument.body);
		const local = expectedText(globals);

		const dropdown = await canvas.findByRole('button', {
			name: local('About', 'Über uns')
		});

		await step('Verify the initial collapsed state', async () => {
			await expect(dropdown).toHaveAttribute('aria-expanded', 'false');
		});

		await step('Expand the navigation dropdown', async () => {
			await userEvent.click(dropdown);

			await expect(dropdown).toHaveAttribute('aria-expanded', 'true');

			await waitFor(async () => {
				await expect(
					body.getByRole('link', {
						name: local('Services', 'Dienstleistungen')
					})
				).toBeVisible();
			});

			await waitFor(async () => {
				await expect(
					body.getByRole('link', {
						name: local('Contact', 'Kontakt')
					})
				).toBeVisible();
			});
		});

		await step('Close the dropdown by clicking outside', async () => {
			await userEvent.click(
				canvas.getByRole('heading', {
					name: local('Page content', 'Seiteninhalt')
				})
			);

			await expect(dropdown).toHaveAttribute('aria-expanded', 'false');
		});
	}
};

export const WithLanguageToggle: Story = {
	args: {
		showLanguageToggle: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates content projection by placing the ' + 'LanguageToggleComponent inside the application header.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const switchToEnglish = /switch to english|zu englisch wechseln|auf englisch wechseln|sprache.*englisch/i;

		const switchToGerman = /switch to german|zu deutsch wechseln|auf deutsch wechseln|sprache.*deutsch/i;

		const initialButtonName = globals['language'] === 'de' ? switchToEnglish : switchToGerman;

		const nextButtonName = globals['language'] === 'de' ? switchToGerman : switchToEnglish;

		await step('Verify localized navigation', async () => {
			await expect(
				await canvas.findByRole('link', {
					name: local('Home', 'Startseite')
				})
			).toBeVisible();
		});

		await step('Switch the application language', async () => {
			await userEvent.click(
				await canvas.findByRole('button', {
					name: initialButtonName
				})
			);

			await expect(
				await canvas.findByRole('link', {
					name: local('Startseite', 'Home')
				})
			).toBeVisible();
		});

		await step('Restore the original language', async () => {
			await userEvent.click(
				await canvas.findByRole('button', {
					name: nextButtonName
				})
			);

			await expect(
				await canvas.findByRole('link', {
					name: local('Home', 'Startseite')
				})
			).toBeVisible();
		});
	}
};

export const Routing: Story = {
	args: {
		showPageContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates navigation between pages using an isolated Angular Router.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals }) => {
		const local = expectedText(globals);

		const home = await canvas.findByRole('link', {
			name: local('Home', 'Startseite')
		});

		const services = await canvas.findByRole('link', {
			name: local('Services', 'Dienstleistungen')
		});

		const contact = await canvas.findByRole('link', {
			name: local('Contact', 'Kontakt')
		});

		await step('Navigate through the header using Tab', async () => {
			await userEvent.tab();
			await expect(home).toHaveFocus();

			await userEvent.tab();
			await expect(services).toHaveFocus();

			await userEvent.tab();
			await expect(contact).toHaveFocus();
		});

		await step('Navigate to the home page', async () => {
			await userEvent.click(home);

			await expect(await canvas.findByText(local('Welcome to the home page.', 'Willkommen auf der Startseite.'))).toBeVisible();
		});

		await step('Navigate to the services page', async () => {
			await userEvent.click(services);

			await expect(
				await canvas.findByText(local('Welcome to the services page.', 'Willkommen auf der Dienstleistungsseite.'))
			).toBeVisible();
		});

		await step('Navigate to the contact page', async () => {
			await userEvent.click(contact);

			await expect(await canvas.findByText(local('Welcome to the contact page.', 'Willkommen auf der Kontaktseite.'))).toBeVisible();
		});
	}
};
