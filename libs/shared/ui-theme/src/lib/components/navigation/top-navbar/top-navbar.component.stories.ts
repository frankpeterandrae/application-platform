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

import { IconDefinition } from '../../../enums';
import type { MenuItem, TopNavbarItem } from '../../../model';
import { expectedText, storyText } from '../../../story-text';
import { LanguageToggleComponent } from '../../controls/language-toggle/language-toggle.component';

import { TopNavbarComponent } from './top-navbar.component';

const navigationItems: TopNavbarItem[] = [
	{
		id: 'home',
		label: 'Home',
		icon: IconDefinition.HOUSE,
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

const dropdownItems: TopNavbarItem[] = [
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
	public readonly menuItems = input<TopNavbarItem[]>([]);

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
The TopNavbarComponent provides responsive horizontal navigation
with automatic overflow distribution, hierarchical navigation groups
and a mobile burger menu.

Navigation items are distributed according to the available container
width and their configured placement preferences.

## Import

\`\`\`typescript
import {
    TopNavbarComponent,
    LanguageToggleComponent,
    type TopNavbarItem
} from '@application-platform/shared-ui-theme';
\`\`\`

Add the required components to the imports of your Angular component.

## Basic usage

\`\`\`html
<theme-topnavbar [menuItems]="menuItems">
    <theme-language-toggle />
</theme-topnavbar>
\`\`\`

HeaderComponent already includes TopNavbarComponent and forwards
projected content to the navigation bar.

## Navigation configuration

\`\`\`typescript
protected readonly menuItems: TopNavbarItem[] = [
    {
        id: 'home',
        label: 'Home',
        route: '/',
        placement: 'preferred'
    },
    {
        id: 'about',
        label: 'About',
        children: [
            {
                id: 'services',
                label: 'Services',
                route: '/about/services'
            },
            {
                id: 'contact',
                label: 'Contact',
                route: '/about/contact'
            }
        ]
    },
    {
        id: 'settings',
        label: 'Settings',
        route: '/settings',
        placement: 'overflow'
    }
];
\`\`\`

Use stable, unique identifiers throughout the navigation hierarchy.

Labels support strings and Angular signals. Use translated labels
for application navigation.

## Navigation items

| Property | Required | Description |
| --- | --- | --- |
| id | Yes | Stable identifier of the navigation item. |
| label | Yes | Text or reactive signal containing the label. |
| icon | No | Optional SVG icon identifier. |
| route | No | Angular Router destination. |
| children | No | Nested navigation entries. |
| placement | No | Placement preference for top-level entries. |

Items with children render as navigation groups.
Items without children require a route to render as links.

A group route contributes to active route detection.
Activating the group button expands its contents.

## Placement

| Value | Behavior |
| --- | --- |
| auto | Display the item when sufficient space is available. |
| preferred | Prioritize the item over automatically placed items. |
| overflow | Always display the item inside the burger menu. |

Automatic placement is the default.

Placement applies to top-level entries. Nested entries remain
within their parent group.

## Responsive behavior

The navigation observes the available container width and the rendered
dimensions of individual entries.

- Items move into the burger menu as available space decreases.
- Items return automatically when sufficient space becomes available.
- Preferred items remain visible longer than automatically placed items.
- Permanently overflowed items remain inside the burger menu.
- The original order is preserved within each presentation area.
- The burger trigger disappears when no overflow entries remain.

Changes to translated labels and item dimensions trigger redistribution.

## Mobile navigation

Below a viewport width of 40rem, all navigation entries are displayed
inside a single burger menu regardless of their placement preferences.

The configured placement is restored when returning to a larger viewport.

Container width and viewport width are evaluated independently.

## Projected content

Additional controls can be projected into the navigation bar.

Projected controls remain outside the overflow area and reserve
their required space.

Typical examples include language selectors and application actions.

## Active routes

Active links are determined through Angular Router.

- Links match their exact route path.
- Query parameters, matrix parameters and fragments are ignored.
- Active child routes highlight their ancestor groups.
- Groups without routes can become active through their descendants.
- The burger trigger is highlighted when it contains an active item.

Only the current navigation link receives aria-current="page".

## Keyboard interaction

| Key | Behavior |
| --- | --- |
| Tab | Move to the next interactive element. |
| Shift + Tab | Move to the previous interactive element. |
| Enter | Activate a link or toggle a navigation group. |
| Space | Toggle a focused navigation button. |
| Escape | Collapse the nearest expanded group or close the menu. |

## Focus management

When a focused navigation entry moves into overflow, focus is transferred
to the burger trigger.

When the focused burger trigger disappears, focus returns to an available
navigation entry.

Open menus close when the distribution of navigation entries changes.
Focus outside the navigation remains unaffected.

## Accessibility

Use descriptive labels and provide accessible projected controls.

Navigation links and group buttons use native HTML elements.
Decorative icons and passive measurement elements are hidden from
assistive technologies.

## Storybook controls

The showLanguageToggle, showPageContent and maxWidth controls belong
to the Storybook host and are not inputs of TopNavbarComponent.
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
			description: 'Top-level navigation items with optional placement preferences.',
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
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const body = within(canvasElement.ownerDocument.body);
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
			await expect(home).toHaveAttribute('aria-current', 'page');
		});

		await step('Open the dropdown', async () => {
			await userEvent.click(dropdown);

			await expect(dropdown).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Navigate to a child route', async () => {
			await userEvent.click(
				await body.findByRole('link', {
					name: local('Services', 'Dienstleistungen')
				})
			);

			await expect(
				await canvas.findByText(local('Welcome to the services page.', 'Willkommen auf der Dienstleistungsseite.'))
			).toBeVisible();

			await expect(dropdown).toHaveAttribute('aria-expanded', 'false');

			await expect(dropdown.closest('theme-menu')).toHaveClass('link-active');

			await expect(home).not.toHaveClass('link-active');

			await expect(home).not.toHaveAttribute('aria-current');
			await expect(dropdown).not.toHaveAttribute('aria-current');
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
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const body = within(canvasElement.ownerDocument.body);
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

		await step('Open the dropdown using Enter and focus the first link', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(dropdown).toHaveAttribute('aria-expanded', 'true');

			const services = await body.findByRole('link', {
				name: local('Services', 'Dienstleistungen')
			});

			await waitFor(async () => {
				await expect(services).toHaveFocus();
			});
		});

		await step('Navigate between menu entries using Tab and Shift+Tab', async () => {
			const services = body.getByRole('link', {
				name: local('Services', 'Dienstleistungen')
			});

			const contact = body.getByRole('link', {
				name: local('Contact', 'Kontakt')
			});

			await userEvent.tab();
			await expect(contact).toHaveFocus();

			await userEvent.tab({ shift: true });
			await expect(services).toHaveFocus();

			await expect(dropdown).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Close the dropdown using Escape', async () => {
			await userEvent.keyboard('{Escape}');

			await expect(dropdown).toHaveAttribute('aria-expanded', 'false');
			await expect(dropdown).toHaveFocus();

			await waitFor(async () => {
				await expect(
					body.queryByRole('link', {
						name: local('Services', 'Dienstleistungen')
					})
				).not.toBeInTheDocument();
			});
		});

		await step('Open the dropdown using Space', async () => {
			await userEvent.keyboard(' ');

			await expect(dropdown).toHaveAttribute('aria-expanded', 'true');

			await userEvent.keyboard('{Escape}');

			await expect(dropdown).toHaveAttribute('aria-expanded', 'false');
		});
	}
};

export const NarrowLayout: Story = {
	args: {
		menuItems: navigationItems,
		showLanguageToggle: true,
		maxWidth: '100%'
	},
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates automatic overflow distribution, focus transfer ' +
					'and projected controls when the available container width changes.'
			}
		}
	},
	play: async ({ canvas, canvasElement, step, globals }) => {
		const local = expectedText(globals);

		const navbar = canvasElement.querySelector<HTMLElement>('theme-topnavbar');

		if (!navbar) {
			throw new Error('TopNavbarComponent was not rendered.');
		}

		const navigation = await canvas.findByRole('navigation');

		const languageToggle = await canvas.findByRole('button', {
			name: /switch to|wechseln/i
		});

		const contactName = local('Contact', 'Kontakt');
		const homeName = local('Home', 'Startseite');

		const originalWidth = navbar.style.width;

		try {
			await step('Display all navigation entries', async () => {
				navbar.style.width = '60rem';

				await waitFor(async () => {
					await expect(canvas.getAllByRole('link')).toHaveLength(3);

					await expect(canvas.queryByRole('button', { name: 'Navigation' })).not.toBeInTheDocument();
				});

				const home = canvas.getByRole('link', { name: homeName });

				await expect(home.querySelector('fast-svg')).toBeInTheDocument();
				await expect(languageToggle).toBeVisible();
			});

			await step('Move focused navigation entries into overflow', async () => {
				const contact = canvas.getByRole('link', {
					name: contactName
				});

				contact.focus();

				await expect(contact).toHaveFocus();
				await canvasElement.ownerDocument.fonts.ready;

				const measurements = navigation.querySelectorAll<HTMLElement>('.navigation-measurement');

				const triggerMeasurement = navigation.querySelector<HTMLElement>('.navigation-trigger-measurement');

				if (measurements.length < 2 || !triggerMeasurement) {
					throw new Error('Navigation measurements are unavailable.');
				}

				const styles = getComputedStyle(navigation);
				const gap = Number.parseFloat(styles.columnGap);

				const reservedWidth =
					navbar.getBoundingClientRect().width -
					navigation.getBoundingClientRect().width +
					Number.parseFloat(styles.paddingLeft) +
					Number.parseFloat(styles.paddingRight);

				const firstItemWidth = measurements[0].getBoundingClientRect().width;
				const secondItemWidth = measurements[1].getBoundingClientRect().width;
				const triggerWidth = triggerMeasurement.getBoundingClientRect().width;

				const minimumWidth = reservedWidth + firstItemWidth + triggerWidth + gap;
				const maximumWidth = minimumWidth + secondItemWidth + gap;

				const requiredWidth = Math.ceil((minimumWidth + maximumWidth) / 2);

				navbar.style.width = `${requiredWidth}px`;

				await waitFor(async () => {
					await expect(canvas.getAllByRole('link')).toHaveLength(1);

					await expect(canvas.getByRole('link', { name: homeName })).toBeVisible();

					await expect(canvas.queryByRole('link', { name: contactName })).not.toBeInTheDocument();

					const burger = canvas.getByRole('button', {
						name: 'Navigation'
					});

					await expect(burger).toHaveFocus();
					await expect(burger).toHaveAttribute('aria-expanded', 'false');
				});

				await expect(languageToggle).toBeVisible();

				await expect(navigation.scrollWidth).toBeLessThanOrEqual(navigation.clientWidth + 1);
			});

			await step('Restore navigation entries without opening the menu', async () => {
				navbar.style.width = '60rem';

				await waitFor(async () => {
					await expect(canvas.getAllByRole('link')).toHaveLength(3);

					await expect(canvas.getByRole('link', { name: contactName })).toBeVisible();

					await expect(canvas.queryByRole('button', { name: 'Navigation' })).not.toBeInTheDocument();

					await expect(canvas.getByRole('link', { name: homeName })).toHaveFocus();
				});

				await expect(languageToggle).toBeVisible();
			});
		} finally {
			navbar.style.width = originalWidth;
		}
	}
};

export const MobileNavigation: Story = {
	args: {
		menuItems: [
			{
				...navigationItems[0],
				placement: 'preferred'
			},
			dropdownItems[1]
		],
		showLanguageToggle: true
	},
	globals: {
		viewport: {
			value: 'mobile1',
			isRotated: false
		}
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates mobile navigation with nested groups, ' + 'projected controls and keyboard focus restoration.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, step, globals }) => {
		const body = within(canvasElement.ownerDocument.body);
		const local = expectedText(globals);

		const burger = await canvas.findByRole('button', {
			name: 'Navigation'
		});

		await step('Display a single mobile navigation trigger', async () => {
			await expect(canvas.queryAllByRole('link')).toHaveLength(0);

			await expect(burger).toHaveAttribute('aria-expanded', 'false');

			await expect(
				canvas.getByRole('button', {
					name: /switch to|wechseln/i
				})
			).toBeVisible();
		});

		await step('Open the mobile navigation', async () => {
			await userEvent.click(burger);

			await expect(burger).toHaveAttribute('aria-expanded', 'true');

			const home = await body.findByRole('link', {
				name: local('Home', 'Startseite')
			});

			await waitFor(async () => {
				await expect(home).toHaveFocus();
			});
		});

		const about = await body.findByRole('button', {
			name: local('About', 'Über uns')
		});

		await step('Expand a nested navigation group', async () => {
			await userEvent.tab();
			await expect(about).toHaveFocus();

			await userEvent.keyboard('{Enter}');

			await expect(about).toHaveAttribute('aria-expanded', 'true');
			await expect(burger).toHaveAttribute('aria-expanded', 'true');

			const services = await body.findByRole('link', {
				name: local('Services', 'Dienstleistungen')
			});

			await userEvent.tab();
			await expect(services).toHaveFocus();
		});

		await step('Collapse the nested group using Escape', async () => {
			await userEvent.keyboard('{Escape}');

			await expect(about).toHaveAttribute('aria-expanded', 'false');
			await expect(about).toHaveFocus();
			await expect(burger).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Close the mobile navigation using Escape', async () => {
			await userEvent.keyboard('{Escape}');

			await expect(burger).toHaveAttribute('aria-expanded', 'false');
			await expect(burger).toHaveFocus();
		});
	}
};
