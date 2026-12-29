/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, signal } from '@angular/core';
import { translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';

import { IconDefinition } from '../../../enums';
import { expectedText } from '../../../story-text';

import { MenuItemDirective } from './menu-item.directive';
import { MenuComponent } from './menu.component';

/**
 * Demonstrates menu triggers, navigation links and actions.
 */
@Component({
	selector: 'theme-menu-story-host',
	imports: [MenuComponent, MenuItemDirective, FastSvgComponent],
	template: `
		<div class="menu-examples">
			<theme-menu [label]="navigation()">
				<fast-svg themeMenuTrigger [name]="icons.BARS" size="24" aria-hidden="true" />

				<a themeMenuItem href="#home" aria-current="page">
					<fast-svg [name]="icons.HOUSE" size="18" aria-hidden="true" />
					{{ home() }}
				</a>

				<a themeMenuItem href="#projects">
					<fast-svg [name]="icons.BRUSH" size="18" aria-hidden="true" />
					{{ projects() }}
				</a>

				<a themeMenuItem href="#profile">
					<fast-svg [name]="icons.AVATAR" size="18" aria-hidden="true" />
					{{ profile() }}
				</a>

				<hr />

				<a themeMenuItem href="#contact">
					<fast-svg [name]="icons.MAIL" size="18" aria-hidden="true" />
					{{ contact() }}
				</a>
			</theme-menu>

			<theme-menu [label]="moreActions()">
				<fast-svg themeMenuTrigger [name]="icons.ELLIPSIS" size="24" aria-hidden="true" />

				<button themeMenuItem type="button" (click)="selectedAction.set(edit())">
					<fast-svg [name]="icons.BRUSH" size="18" aria-hidden="true" />
					{{ edit() }}
				</button>

				<button themeMenuItem type="button" disabled>
					<fast-svg [name]="icons.CHECK" size="18" aria-hidden="true" />
					{{ save() }}
				</button>

				<hr />

				<button themeMenuItem type="button" (click)="selectedAction.set(deleteLabel())">
					<fast-svg [name]="icons.TRASH_CAN" size="18" aria-hidden="true" />
					{{ deleteLabel() }}
				</button>
			</theme-menu>

			<theme-menu [label]="options()">
				<span themeMenuTrigger class="menu-text-trigger">
					{{ options() }}

					<fast-svg [name]="icons.CARET_DOWN" size="16" aria-hidden="true" />
				</span>

				<button themeMenuItem type="button" (click)="selectedAction.set(profile())">
					{{ profile() }}
				</button>

				<button themeMenuItem type="button" (click)="selectedAction.set(settings())">
					{{ settings() }}
				</button>

				<hr />

				<button themeMenuItem type="button" (click)="selectedAction.set(logout())">
					{{ logout() }}
				</button>
			</theme-menu>
		</div>

		<p aria-live="polite">
			{{ selectedAction() }}
		</p>
	`,
	styles: `
		.menu-examples {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 2rem;
			padding: 1rem;
		}

		.menu-text-trigger {
			display: inline-flex;
			align-items: center;
			gap: 0.5rem;
		}
	`
})
class MenuStoryHostComponent {
	protected readonly icons = IconDefinition;

	protected readonly selectedAction = signal('');

	protected readonly navigation = translateSignal('storybook.menu.navigation');
	protected readonly moreActions = translateSignal('storybook.menu.moreActions');
	protected readonly options = translateSignal('storybook.menu.options');
	protected readonly profile = translateSignal('storybook.menu.profile');
	protected readonly logout = translateSignal('storybook.menu.logout');

	protected readonly home = translateSignal('storybook.header.home');
	protected readonly contact = translateSignal('storybook.header.contact');

	protected readonly projects = translateSignal('storybook.sidebar.projects');
	protected readonly settings = translateSignal('storybook.sidebar.settings');

	protected readonly edit = translateSignal('storybook.common.edit');
	protected readonly save = translateSignal('storybook.common.save');
	protected readonly deleteLabel = translateSignal('storybook.common.delete');
}

/**
 * Demonstrates dynamically changing projected menu items.
 */
@Component({
	selector: 'theme-dynamic-menu-story-host',
	imports: [MenuComponent, MenuItemDirective],
	template: `
		<theme-menu [label]="dynamicItems()">
			@for (item of items(); track item) {
				<button themeMenuItem type="button" (click)="selectedItem.set(item)">{{ itemLabel() }} {{ item }}</button>
			}

			<hr />

			<button type="button" class="fpa-menu-item" (click)="addItem()">
				{{ addItemLabel() }}
			</button>

			<button type="button" class="fpa-menu-item" [disabled]="items().length === 0" (click)="removeItem()">
				{{ removeItemLabel() }}
			</button>
		</theme-menu>

		<p aria-live="polite">
			@if (selectedItem() !== null) {
				{{ itemLabel() }} {{ selectedItem() }}
			}
		</p>
	`
})
class DynamicMenuStoryHostComponent {
	protected readonly items = signal([1, 2, 3]);

	protected readonly selectedItem = signal<number | null>(null);

	protected readonly dynamicItems = translateSignal('storybook.menu.dynamicItems');
	protected readonly addItemLabel = translateSignal('storybook.menu.addItem');
	protected readonly removeItemLabel = translateSignal('storybook.menu.removeItem');
	protected readonly itemLabel = translateSignal('storybook.menu.item');

	private nextId = 4;

	protected addItem(): void {
		const id = this.nextId++;

		this.items.update((items) => [...items, id]);
	}

	protected removeItem(): void {
		this.items.update((items) => items.slice(0, -1));
	}
}

/**
 * Demonstrates scrollable menus and long item labels.
 */
@Component({
	selector: 'theme-long-menu-story-host',
	imports: [MenuComponent, MenuItemDirective],
	template: `
		<theme-menu [label]="longContent()">
			<button themeMenuItem type="button">
				{{ longLabel() }}
			</button>

			<button themeMenuItem type="button">
				{{ unbreakableLabel }}
			</button>

			<hr />

			@for (item of items; track item) {
				<button themeMenuItem type="button" (click)="selectedItem.set(item)">{{ itemLabel() }} {{ item }}</button>
			}
		</theme-menu>

		<p aria-live="polite">
			@if (selectedItem() !== null) {
				{{ itemLabel() }} {{ selectedItem() }}
			}
		</p>
	`
})
class LongMenuStoryHostComponent {
	protected readonly items = Array.from({ length: 60 }, (_, index) => index + 1);

	protected readonly unbreakableLabel = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.repeat(4);

	protected readonly selectedItem = signal<number | null>(null);

	protected readonly longContent = translateSignal('storybook.menu.longContent');
	protected readonly longLabel = translateSignal('storybook.menu.longLabel');
	protected readonly itemLabel = translateSignal('storybook.menu.item');
}

/**
 * Demonstrates connected overlay positioning at viewport boundaries.
 */
@Component({
	selector: 'theme-positioning-menu-story-host',
	imports: [MenuComponent, MenuItemDirective],
	template: `
		<div class="positioning-container">
			@for (position of positions; track position.id) {
				<theme-menu [label]="position.label()" [class]="position.id">
					<button themeMenuItem type="button">
						{{ edit() }}
					</button>

					<button themeMenuItem type="button">
						{{ save() }}
					</button>

					<hr />

					<button themeMenuItem type="button">
						{{ deleteLabel() }}
					</button>
				</theme-menu>
			}
		</div>
	`,
	styles: `
		.positioning-container {
			position: fixed;
			inset: 1rem;
			pointer-events: none;
		}

		theme-menu {
			position: absolute;
			pointer-events: auto;
		}

		.top-left {
			top: 0;
			left: 0;
		}

		.top-right {
			top: 0;
			right: 0;
		}

		.bottom-left {
			bottom: 0;
			left: 0;
		}

		.bottom-right {
			right: 0;
			bottom: 0;
		}
	`
})
class PositioningMenuStoryHostComponent {
	protected readonly positions = [
		{
			id: 'top-left',
			label: translateSignal('storybook.menu.topLeft')
		},
		{
			id: 'top-right',
			label: translateSignal('storybook.menu.topRight')
		},
		{
			id: 'bottom-left',
			label: translateSignal('storybook.menu.bottomLeft')
		},
		{
			id: 'bottom-right',
			label: translateSignal('storybook.menu.bottomRight')
		}
	];

	protected readonly edit = translateSignal('storybook.common.edit');
	protected readonly save = translateSignal('storybook.common.save');
	protected readonly deleteLabel = translateSignal('storybook.common.delete');
}

const meta: Meta<MenuStoryHostComponent> = {
	title: 'Shared UI/Navigation/Menu',
	component: MenuStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
The MenuComponent provides a reusable disclosure menu for navigation links
and actions. It uses Angular CDK Overlay for positioning and supports
custom triggers, dynamic content projection and keyboard interaction.

## Import

\`\`\`typescript
import {
    MenuComponent,
    MenuItemDirective
} from '@application-platform/shared-ui-theme';
\`\`\`

Add both to the imports of your Angular component.

## Basic usage

The required label provides the accessible name of the trigger and serves
as its default visible content.

\`\`\`html
<theme-menu [label]="actionsLabel()">
    <button themeMenuItem type="button" (click)="edit()">
        {{ editLabel() }}
    </button>

    <button themeMenuItem type="button" (click)="remove()">
        {{ deleteLabel() }}
    </button>
</theme-menu>
\`\`\`

## Custom trigger

Use the \`themeMenuTrigger\` projection selector to replace the default
trigger content with an icon, formatted text or a combination of both.

\`\`\`html
<theme-menu [label]="navigationLabel()">
    <fast-svg
        themeMenuTrigger
        [name]="icons.BARS"
        size="24"
        aria-hidden="true"
    />

    <a themeMenuItem routerLink="/">
        {{ homeLabel() }}
    </a>
</theme-menu>
\`\`\`

The component provides the native trigger button. Project only
non-interactive content into the trigger.

Always provide a meaningful, translated label, particularly for icon-only
triggers.

Common trigger variants include:

- Burger icons for navigation.
- Ellipsis icons for additional actions.
- Text combined with a directional indicator.

## Navigation

Use native anchors with valid destinations or Angular Router links.

\`\`\`html
<theme-menu [label]="navigationLabel()">
    <a
        themeMenuItem
        routerLink="/"
        routerLinkActive="active"
        [routerLinkActiveOptions]="{ exact: true }"
        ariaCurrentWhenActive="page"
    >
        {{ homeLabel() }}
    </a>

    <a themeMenuItem routerLink="/settings">
        {{ settingsLabel() }}
    </a>
</theme-menu>
\`\`\`

Routing and active route detection remain the responsibility of the
consuming component.

The menu provides visual styling for links with
\`aria-current="page"\`.

## Actions

Use native buttons for actions and the native disabled attribute
to prevent interaction.

\`\`\`html
<theme-menu [label]="actionsLabel()">
    <button themeMenuItem type="button" (click)="edit()">
        {{ editLabel() }}
    </button>

    <button
        themeMenuItem
        type="button"
        [disabled]="!canSave()"
        (click)="save()"
    >
        {{ saveLabel() }}
    </button>

    <hr />

    <button themeMenuItem type="button" (click)="remove()">
        {{ deleteLabel() }}
    </button>
</theme-menu>
\`\`\`

The MenuItemDirective automatically closes the menu when an enabled
item is activated.

Set \`closeOnClick\` to false for actions that should keep the menu
open, such as expanding a nested navigation group.

\`\`\`html
<button
themeMenuItem
type="button"
	[closeOnClick]="false"
	[attr.aria-expanded]="expanded()"
(click)="toggleGroup()"
	>
	{{ groupLabel() }}
</button>
\`\`\`

The \`closed\` output is emitted once whenever an open menu closes.
Use it to reset temporary presentation state, such as expanded
navigation groups.

\`\`\`html
<theme-menu
	[label]="navigationLabel()"
(closed)="resetGroups()"
	>
	<!-- Navigation items -->
</theme-menu>
\`\`\`

Use native horizontal rules to separate related groups of actions.

## Dynamic content

Projected content can change while the menu is open.

\`\`\`html
<theme-menu [label]="moreActionsLabel()">
    @for (item of overflowItems(); track item.id) {
        <button
            themeMenuItem
            type="button"
            (click)="execute(item)"
        >
            {{ item.label }}
        </button>
    }
</theme-menu>
\`\`\`

Use stable item identifiers to preserve existing DOM elements and
keyboard focus whenever possible.

When a focused menu item is removed, the component attempts to focus
the next available item, followed by the previous available item.
If no selectable item remains, the menu closes and restores focus
to the trigger.

The consuming component determines which items belong in the menu.
Responsive overflow calculations and item prioritization are handled
separately.

## Public API

| Member | Type | Description |
| --- | --- | --- |
| \`label\` | \`InputSignal<string>\` | Required accessible name and fallback trigger text. |
| \`close(restoreFocus?)\` | \`void\` | Closes the menu and optionally restores trigger focus. |

## Content projection

| Selector | Purpose |
| --- | --- |
| \`[themeMenuTrigger]\` | Custom content inside the native trigger button. |
| \`button[themeMenuItem]\` | Selectable action that closes the menu. |
| \`a[themeMenuItem]\` | Navigation link that closes the menu. |
| Default content | Menu items, separators and additional content. |

## Keyboard interaction

| Key | Behavior |
| --- | --- |
| Enter / Space on trigger | Opens or closes the menu. |
| Tab | Moves to the next available control. |
| Shift + Tab | Moves to the previous available control. |
| Tab on the last control | Closes the menu and continues forward navigation. |
| Shift + Tab on the first control | Closes the menu and restores trigger focus. |
| Enter on a link | Activates the link and closes the menu. |
| Enter / Space on an action | Activates the action and closes the menu. |
| Escape | Closes the menu and restores trigger focus. |

Disabled controls are skipped during sequential keyboard navigation.

## Accessibility

The component follows a disclosure pattern and preserves native link
and button semantics.

- The trigger exposes its current state through \`aria-expanded\`.
- Opening the menu focuses the first available control.
- Keyboard focus remains visible.
- Outside clicks preserve interaction with the clicked element.
- Decorative icons should use \`aria-hidden="true"\`.
- Reduced motion preferences are respected.

The component does not implement an ARIA application menu or a focus trap.

## Positioning

The overlay is connected to its trigger and uses automatic fallback
positions when insufficient space is available.

Supported positions:

- Below, aligned to the start.
- Below, aligned to the end.
- Above, aligned to the start.
- Above, aligned to the end.

Long content supports vertical scrolling. Long labels can wrap across
multiple lines.

## Menu or Select?

| Use case | Component |
| --- | --- |
| Navigation links | MenuComponent |
| Additional actions | MenuComponent |
| Responsive overflow items | MenuComponent |
| Form value selection | SelectComponent |
| Multiple value selection | SelectComponent |

The menu does not manage selected form values or implement
ControlValueAccessor.

## Theming

The component uses shared theme tokens for backgrounds, text, borders,
interaction states and keyboard focus.

It supports all application themes and both light and dark appearance
modes.
`
			}
		}
	}
};

export default meta;

type Story = StoryObj<MenuStoryHostComponent>;

export const Overview: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Compares burger, ellipsis and custom text triggers. ' +
					'Demonstrates navigation links, actions, disabled items, ' +
					'icons, separators and active page styling.'
			}
		}
	}
};

export const KeyboardNavigation: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Verifies keyboard activation, initial focus, disabled items, ' +
					'forward and backward navigation, Escape dismissal and focus restoration.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const navigationTrigger = await canvas.findByRole('button', {
			name: 'Navigation'
		});

		const actionsTrigger = canvas.getByRole('button', {
			name: local('More actions', 'Weitere Aktionen')
		});

		const optionsTrigger = canvas.getByRole('button', {
			name: local('Options', 'Optionen')
		});

		await step('Navigate to the actions trigger', async () => {
			await userEvent.tab();
			await expect(navigationTrigger).toHaveFocus();

			await userEvent.tab();
			await expect(actionsTrigger).toHaveFocus();

			await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'false');
		});

		await step('Open the menu using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			await waitFor(async () => {
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'true');
			});
		});

		const editButton = await body.findByRole('button', {
			name: local('Edit', 'Bearbeiten')
		});

		const saveButton = body.getByRole('button', {
			name: local('Save', 'Speichern')
		});

		const deleteButton = body.getByRole('button', {
			name: local('Delete', 'Löschen')
		});

		await step('Focus the first available action', async () => {
			await waitFor(async () => {
				await expect(editButton).toHaveFocus();
			});
		});

		await step('Skip disabled actions when navigating forward', async () => {
			await expect(saveButton).toBeDisabled();

			await userEvent.tab();

			await expect(deleteButton).toHaveFocus();
			await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Skip disabled actions when navigating backwards', async () => {
			await userEvent.tab({ shift: true });

			await expect(editButton).toHaveFocus();
			await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Close the menu using Shift+Tab on the first action', async () => {
			await userEvent.tab({ shift: true });

			await waitFor(async () => {
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'false');
				await expect(actionsTrigger).toHaveFocus();
				await expect(editButton).not.toBeInTheDocument();
			});
		});

		await step('Open the menu using Space', async () => {
			await userEvent.keyboard(' ');

			const action = await body.findByRole('button', {
				name: local('Edit', 'Bearbeiten')
			});

			await waitFor(async () => {
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'true');
				await expect(action).toHaveFocus();
			});
		});

		await step('Close the menu using Escape', async () => {
			await userEvent.keyboard('{Escape}');

			await waitFor(async () => {
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'false');
				await expect(actionsTrigger).toHaveFocus();
			});
		});

		await step('Activate an action using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			const action = await body.findByRole('button', {
				name: local('Edit', 'Bearbeiten')
			});

			await waitFor(async () => {
				await expect(action).toHaveFocus();
			});

			await userEvent.keyboard('{Enter}');

			await waitFor(async () => {
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'false');
				await expect(actionsTrigger).toHaveFocus();
			});

			await expect(canvas.getByText(local('Edit', 'Bearbeiten'))).toBeVisible();
		});

		await step('Continue navigation after the last action', async () => {
			await userEvent.keyboard('{Enter}');

			const first = await body.findByRole('button', {
				name: local('Edit', 'Bearbeiten')
			});

			const last = body.getByRole('button', {
				name: local('Delete', 'Löschen')
			});

			await waitFor(async () => {
				await expect(first).toHaveFocus();
			});

			await userEvent.tab();
			await expect(last).toHaveFocus();

			const event = new KeyboardEvent('keydown', {
				key: 'Tab',
				bubbles: true,
				cancelable: true
			});

			last.dispatchEvent(event);

			await expect(event.defaultPrevented).toBe(false);

			await waitFor(async () => {
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'false');
				await expect(actionsTrigger).toHaveFocus();
			});

			await userEvent.tab();

			await expect(optionsTrigger).toHaveFocus();
		});
	}
};

export const Actions: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Verifies action selection, disabled menu items ' + 'and automatic menu dismissal.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const trigger = await canvas.findByRole('button', {
			name: local('More actions', 'Weitere Aktionen')
		});

		await step('Open the actions menu', async () => {
			await userEvent.click(trigger);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});
		});

		const editButton = await body.findByRole('button', {
			name: local('Edit', 'Bearbeiten')
		});

		const saveButton = body.getByRole('button', {
			name: local('Save', 'Speichern')
		});

		await step('Ignore disabled actions', async () => {
			await expect(saveButton).toBeDisabled();

			await userEvent.click(saveButton);

			await expect(trigger).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Execute an action and close the menu', async () => {
			await userEvent.click(editButton);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');
				await expect(editButton).not.toBeInTheDocument();
			});

			await expect(canvas.getByText(local('Edit', 'Bearbeiten'))).toBeVisible();
		});

		await step('Reopen the menu and execute another action', async () => {
			await userEvent.click(trigger);

			const deleteButton = await body.findByRole('button', {
				name: local('Delete', 'Löschen')
			});

			await userEvent.click(deleteButton);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');
				await expect(deleteButton).not.toBeInTheDocument();
			});

			await expect(canvas.getByText(local('Delete', 'Löschen'))).toBeVisible();
		});
	}
};

export const OutsideClick: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Verifies outside click dismissal, switching between menus ' + 'and closing an open menu using its trigger.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const navigationTrigger = await canvas.findByRole('button', {
			name: 'Navigation'
		});

		const actionsTrigger = canvas.getByRole('button', {
			name: local('More actions', 'Weitere Aktionen')
		});

		const optionsTrigger = canvas.getByRole('button', {
			name: local('Options', 'Optionen')
		});

		await step('Open the navigation menu', async () => {
			await userEvent.click(navigationTrigger);

			const homeLink = await body.findByRole('link', {
				name: local('Home', 'Startseite')
			});

			await waitFor(async () => {
				await expect(navigationTrigger).toHaveAttribute('aria-expanded', 'true');
				await expect(homeLink).toBeVisible();
			});
		});

		await step('Switch directly to the actions menu', async () => {
			await userEvent.click(actionsTrigger);

			await waitFor(async () => {
				await expect(navigationTrigger).toHaveAttribute('aria-expanded', 'false');
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'true');
			});

			await expect(
				body.queryByRole('link', {
					name: local('Home', 'Startseite')
				})
			).not.toBeInTheDocument();
		});

		await step('Switch directly to the options menu', async () => {
			await userEvent.click(optionsTrigger);

			await waitFor(async () => {
				await expect(actionsTrigger).toHaveAttribute('aria-expanded', 'false');
				await expect(optionsTrigger).toHaveAttribute('aria-expanded', 'true');
			});
		});

		await step('Close the menu using its trigger', async () => {
			await userEvent.click(optionsTrigger);

			await waitFor(async () => {
				await expect(optionsTrigger).toHaveAttribute('aria-expanded', 'false');
			});
		});

		await step('Close the menu by clicking outside', async () => {
			await userEvent.click(navigationTrigger);

			await waitFor(async () => {
				await expect(navigationTrigger).toHaveAttribute('aria-expanded', 'true');
			});

			await userEvent.click(canvasElement);

			await waitFor(async () => {
				await expect(navigationTrigger).toHaveAttribute('aria-expanded', 'false');
			});
		});
	}
};

export const Navigation: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates navigation links with icons, an active page ' + 'and automatic menu dismissal after selection.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const trigger = await canvas.findByRole('button', {
			name: 'Navigation'
		});

		await step('Open the navigation menu', async () => {
			await userEvent.click(trigger);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});
		});

		const homeLink = await body.findByRole('link', {
			name: local('Home', 'Startseite')
		});

		const projectsLink = body.getByRole('link', {
			name: local('Projects', 'Projekte')
		});

		const profileLink = body.getByRole('link', {
			name: local('Profile', 'Profil')
		});

		const contactLink = body.getByRole('link', {
			name: local('Contact', 'Kontakt')
		});

		await step('Display all navigation links', async () => {
			await waitFor(async () => {
				await expect(homeLink).toBeVisible();
				await expect(projectsLink).toBeVisible();
				await expect(profileLink).toBeVisible();
				await expect(contactLink).toBeVisible();
			});
		});

		await step('Preserve native link destinations', async () => {
			await expect(homeLink).toHaveAttribute('href', '#home');
			await expect(projectsLink).toHaveAttribute('href', '#projects');
			await expect(profileLink).toHaveAttribute('href', '#profile');
			await expect(contactLink).toHaveAttribute('href', '#contact');
		});

		await step('Identify the current page', async () => {
			await expect(homeLink).toHaveAttribute('aria-current', 'page');
			await expect(projectsLink).not.toHaveAttribute('aria-current');
			await expect(profileLink).not.toHaveAttribute('aria-current');
			await expect(contactLink).not.toHaveAttribute('aria-current');
		});

		await step('Focus the first navigation link', async () => {
			await waitFor(async () => {
				await expect(homeLink).toHaveFocus();
			});
		});

		await step('Close the menu after selecting a link', async () => {
			projectsLink.addEventListener('click', (event) => event.preventDefault(), { once: true });

			await userEvent.click(projectsLink);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');
				await expect(projectsLink).not.toBeInTheDocument();
			});
		});
	}
};

export const DynamicItems: Story = {
	render: () => ({
		moduleMetadata: {
			imports: [DynamicMenuStoryHostComponent]
		},
		template: '<theme-dynamic-menu-story-host />'
	}),
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates adding and removing projected menu items ' + 'while the menu remains open.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const trigger = await canvas.findByRole('button', {
			name: local('Dynamic items', 'Dynamische Einträge')
		});

		await step('Open the dynamic menu', async () => {
			await userEvent.click(trigger);

			await waitFor(async () => {
				await expect(
					body.getByRole('button', {
						name: local('Item 1', 'Eintrag 1')
					})
				).toBeVisible();
			});
		});

		const addButton = body.getByRole('button', {
			name: local('Add item', 'Eintrag hinzufügen')
		});

		const removeButton = body.getByRole('button', {
			name: local('Remove item', 'Eintrag entfernen')
		});

		await step('Add an item without closing the menu', async () => {
			await userEvent.click(addButton);

			await waitFor(async () => {
				await expect(
					body.getByRole('button', {
						name: local('Item 4', 'Eintrag 4')
					})
				).toBeVisible();

				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});
		});

		await step('Remove an item without closing the menu', async () => {
			await userEvent.click(removeButton);

			await waitFor(async () => {
				await expect(
					body.queryByRole('button', {
						name: local('Item 4', 'Eintrag 4')
					})
				).not.toBeInTheDocument();

				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});
		});

		await step('Preserve focus when removing a focused item', async () => {
			const item = body.getByRole('button', {
				name: local('Item 3', 'Eintrag 3')
			});

			const previousItem = body.getByRole('button', {
				name: local('Item 2', 'Eintrag 2')
			});

			item.focus();

			await expect(item).toHaveFocus();

			// Simulate an external update without moving focus to the control.
			removeButton.click();

			await waitFor(async () => {
				await expect(item).not.toBeInTheDocument();
				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
				await expect(previousItem).toHaveFocus();
			});
		});

		await step('Select a dynamically added item', async () => {
			await userEvent.click(addButton);

			const item = await body.findByRole('button', {
				name: local('Item 5', 'Eintrag 5')
			});

			await userEvent.click(item);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');

				await expect(canvas.getByText(local('Item 5', 'Eintrag 5'))).toBeVisible();
			});
		});
	}
};

export const LongContent: Story = {
	render: () => ({
		moduleMetadata: {
			imports: [LongMenuStoryHostComponent]
		},
		template: '<theme-long-menu-story-host />'
	}),
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates scrolling, multiline labels and long ' + 'unbreakable text within the available viewport.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const document = canvasElement.ownerDocument;
		const body = within(document.body);

		const trigger = await canvas.findByRole('button', {
			name: local('Long menu', 'Umfangreiches Menü')
		});

		await step('Open the long menu', async () => {
			await userEvent.click(trigger);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'true');
			});
		});

		const lastItem = await body.findByRole('button', {
			name: local('Item 60', 'Eintrag 60')
		});

		const panel = lastItem.closest<HTMLElement>('.fpa-menu-panel');

		if (!panel) {
			throw new Error('Menu panel not found');
		}

		await step('Display a scrollable menu', async () => {
			await waitFor(async () => {
				await expect(panel).toBeVisible();
				await expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
			});
		});

		await step('Prevent horizontal overflow', async () => {
			await expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth);
		});

		await step('Keep the menu within the viewport', async () => {
			await waitFor(async () => {
				const bounds = panel.getBoundingClientRect();

				await expect(bounds.top).toBeGreaterThanOrEqual(0);
				await expect(bounds.left).toBeGreaterThanOrEqual(0);
				await expect(bounds.bottom).toBeLessThanOrEqual(document.documentElement.clientHeight);
				await expect(bounds.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
			});
		});

		await step('Scroll to the last menu item', async () => {
			lastItem.scrollIntoView({ block: 'nearest' });

			await waitFor(async () => {
				const panelBounds = panel.getBoundingClientRect();
				const itemBounds = lastItem.getBoundingClientRect();

				await expect(panel.scrollTop).toBeGreaterThan(0);
				await expect(itemBounds.top).toBeGreaterThanOrEqual(panelBounds.top);
				await expect(itemBounds.bottom).toBeLessThanOrEqual(panelBounds.bottom);
			});
		});

		await step('Select the last menu item', async () => {
			await userEvent.click(lastItem);

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');
				await expect(panel).not.toBeInTheDocument();
			});

			await expect(canvas.getByText(local('Item 60', 'Eintrag 60'))).toBeVisible();
		});
	}
};

export const Positioning: Story = {
	render: () => ({
		moduleMetadata: {
			imports: [PositioningMenuStoryHostComponent]
		},
		template: '<theme-positioning-menu-story-host />'
	}),
	parameters: {
		layout: 'fullscreen',
		docs: {
			story: {
				inline: false,
				height: '400px'
			},
			description: {
				story: 'Verifies automatic overlay positioning and viewport ' + 'boundaries for triggers placed in all four corners.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const document = canvasElement.ownerDocument;
		const body = within(document.body);

		const positions = [
			{
				label: local('Top left', 'Oben links'),
				description: 'Open below the top-left trigger',
				above: false,
				alignRight: false
			},
			{
				label: local('Top right', 'Oben rechts'),
				description: 'Open below the top-right trigger',
				above: false,
				alignRight: true
			},
			{
				label: local('Bottom left', 'Unten links'),
				description: 'Open above the bottom-left trigger',
				above: true,
				alignRight: false
			},
			{
				label: local('Bottom right', 'Unten rechts'),
				description: 'Open above the bottom-right trigger',
				above: true,
				alignRight: true
			}
		];

		for (const position of positions) {
			await step(position.description, async () => {
				const trigger = await canvas.findByRole('button', {
					name: position.label
				});

				await userEvent.click(trigger);

				const action = await body.findByRole('button', {
					name: local('Edit', 'Bearbeiten')
				});

				const panel = action.closest<HTMLElement>('.fpa-menu-panel');

				if (!panel) {
					throw new Error('Menu panel not found');
				}

				await waitFor(async () => {
					await expect(panel).toBeVisible();

					const triggerBounds = trigger.getBoundingClientRect();
					const panelBounds = panel.getBoundingClientRect();

					await expect(panelBounds.top).toBeGreaterThanOrEqual(0);
					await expect(panelBounds.left).toBeGreaterThanOrEqual(0);

					await expect(panelBounds.bottom).toBeLessThanOrEqual(document.documentElement.clientHeight + 1);

					await expect(panelBounds.right).toBeLessThanOrEqual(document.documentElement.clientWidth + 1);

					if (position.above) {
						await expect(panelBounds.bottom).toBeLessThanOrEqual(triggerBounds.top);
					} else {
						await expect(panelBounds.top).toBeGreaterThanOrEqual(triggerBounds.bottom);
					}

					const horizontalOffset = position.alignRight
						? panelBounds.right - triggerBounds.right
						: panelBounds.left - triggerBounds.left;

					await expect(Math.abs(horizontalOffset)).toBeLessThanOrEqual(1);
				});

				await userEvent.keyboard('{Escape}');

				await waitFor(async () => {
					await expect(trigger).toHaveAttribute('aria-expanded', 'false');
					await expect(panel).not.toBeInTheDocument();
					await expect(trigger).toHaveFocus();
				});
			});
		}
	}
};
