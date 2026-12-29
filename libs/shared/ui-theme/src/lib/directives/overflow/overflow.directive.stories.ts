/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */
import { Component, computed, input, signal, type Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, waitFor, within } from 'storybook/test';

import { RangeInputComponent } from '../../components/forms/range-input/range-input.component';
import { MenuItemDirective } from '../../components/overlay/menu/menu-item.directive';
import { MenuComponent } from '../../components/overlay/menu/menu.component';
import { IconDefinition } from '../../enums';
import { expectedText } from '../../story-text';

import { OverflowMeasureDirective } from './overflow-measure.directive';
import { OverflowDirective } from './overflow.directive';
import type { OverflowPlacement } from './overflow.model';

interface OverflowStoryItem {
	id: string;
	label: Signal<string>;
	placement: OverflowPlacement;
}

/**
 * Demonstrates responsive item distribution within a horizontal container.
 */
@Component({
	selector: 'theme-overflow-story-host',
	imports: [
		FormsModule,
		RangeInputComponent,
		OverflowDirective,
		OverflowMeasureDirective,
		MenuComponent,
		MenuItemDirective,
		FastSvgComponent
	],
	template: `
		<div class="overflow-demo">
			<div class="overflow-controls">
				<theme-range-input
					[min]="44"
					[max]="1100"
					[step]="1"
					[label]="containerWidthLabel()"
					[ngModel]="containerWidth()"
					(ngModelChange)="containerWidth.set($event)"
					[showInput]="true"
				/>
			</div>

			<div
				themeOverflow
				#layout="themeOverflow"
				class="overflow-navigation"
				[style.width.px]="containerWidth()"
				[overflowItems]="items()"
				[overflowGap]="8"
			>
				<div class="fpa-overflow-measurements" aria-hidden="true" inert>
					@for (item of items(); track item.id) {
						<span themeOverflowMeasure class="overflow-navigation-item" [overflowPlacement]="item.placement">
							{{ item.label() }}
						</span>
					}

					<span themeOverflowMeasure class="overflow-trigger-measurement" overflowPlacement="trigger"></span>
				</div>

				@for (item of layout.visible(); track item.id) {
					<button
						type="button"
						class="overflow-navigation-item"
						[class.active]="selectedId() === item.id"
						(click)="selectedId.set(item.id)"
					>
						{{ item.label() }}
					</button>
				}

				@if (layout.overflow().length) {
					<theme-menu [label]="moreActionsLabel()">
						<fast-svg themeMenuTrigger [name]="icons.ELLIPSIS" size="20" aria-hidden="true" />

						@for (item of layout.overflow(); track item.id) {
							<button themeMenuItem type="button" (click)="selectedId.set(item.id)">
								{{ item.label() }}
							</button>
						}
					</theme-menu>
				}
			</div>

			@if (layout.ready()) {
				<div class="overflow-statistics">
					<span>
						{{ visibleLabel() }}:
						<strong>{{ layout.visible().length }}</strong>
					</span>

					<span>
						{{ overflowLabel() }}:
						<strong>{{ layout.overflow().length }}</strong>
					</span>
				</div>
			}

			<p aria-live="polite">
				@if (selectedItem(); as item) {
					{{ selectedLabel() }}: {{ item.label() }}
				}
			</p>
		</div>
	`,
	styles: `
		:host {
			display: block;
			width: 100%;
		}

		.overflow-demo {
			display: flex;
			flex-direction: column;
			gap: 1.5rem;
		}

		.overflow-controls {
			width: 100%;
			max-width: 32rem;
		}

		.overflow-navigation {
			max-width: 100%;
			min-height: 2.75rem;

			background-color: var(--fpa-surface);
			outline: 1px solid var(--fpa-border);
			border-radius: 0.5rem;
		}

		.overflow-navigation-item {
			display: inline-flex;
			align-items: center;
			justify-content: center;

			box-sizing: border-box;
			min-height: 2.75rem;
			padding: 0.5rem 0.75rem;

			font: inherit;
			white-space: nowrap;

			color: var(--fpa-text);
			background-color: transparent;

			border: 0;
			border-radius: 0.5rem;
		}

		button.overflow-navigation-item {
			cursor: pointer;
		}

		button.overflow-navigation-item:hover {
			background-color: var(--fpa-hover);
		}

		button.overflow-navigation-item.active {
			background-color: var(--fpa-active);
			color: var(--fpa-accent-text);
		}

		.overflow-trigger-measurement {
			width: max(2.75rem, calc(1rem + 22px));
		}

		.overflow-statistics {
			display: flex;
			flex-wrap: wrap;
			gap: 1rem;
		}
	`
})
class OverflowStoryHostComponent {
	public readonly usePlacement = input(false);

	protected readonly icons = IconDefinition;

	protected readonly containerWidth = signal(600);

	protected readonly selectedId = signal<string | null>(null);

	protected readonly containerWidthLabel = translateSignal('storybook.overflow.containerWidth');

	protected readonly visibleLabel = translateSignal('storybook.overflow.visible');

	protected readonly overflowLabel = translateSignal('storybook.overflow.overflow');

	protected readonly selectedLabel = translateSignal('storybook.overflow.selected');

	protected readonly moreActionsLabel = translateSignal('storybook.menu.moreActions');

	private readonly homeLabel = translateSignal('storybook.header.home');

	private readonly aboutLabel = translateSignal('storybook.header.about');

	private readonly servicesLabel = translateSignal('storybook.header.services');

	private readonly projectsLabel = translateSignal('storybook.sidebar.projects');

	private readonly dashboardLabel = translateSignal('storybook.sidebar.dashboard');

	private readonly contactLabel = translateSignal('storybook.header.contact');

	private readonly profileLabel = translateSignal('storybook.menu.profile');

	private readonly settingsLabel = translateSignal('storybook.sidebar.settings');

	protected readonly items = computed<OverflowStoryItem[]>(() => [
		{
			id: 'home',
			label: this.homeLabel,
			placement: 'auto'
		},
		{
			id: 'about',
			label: this.aboutLabel,
			placement: 'auto'
		},
		{
			id: 'services',
			label: this.servicesLabel,
			placement: 'auto'
		},
		{
			id: 'projects',
			label: this.projectsLabel,
			placement: 'auto'
		},
		{
			id: 'dashboard',
			label: this.dashboardLabel,
			placement: 'auto'
		},
		{
			id: 'contact',
			label: this.contactLabel,
			placement: this.usePlacement() ? 'preferred' : 'auto'
		},
		{
			id: 'profile',
			label: this.profileLabel,
			placement: 'auto'
		},
		{
			id: 'settings',
			label: this.settingsLabel,
			placement: this.usePlacement() ? 'overflow' : 'auto'
		}
	]);

	protected readonly selectedItem = computed(() => this.items().find((item) => item.id === this.selectedId()));
}

const meta: Meta<OverflowStoryHostComponent> = {
	title: 'Shared UI/Navigation/Overflow',
	component: OverflowStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
The OverflowDirective distributes items between a horizontal container
and an overflow area based on the available width.

It observes the container and individual measurement elements using
ResizeObserver and exposes the calculated distribution through Angular signals.

The consuming component controls how visible and overflowed items are rendered.

## Import

\`\`\`typescript
import {
    OverflowDirective,
    OverflowMeasureDirective
} from '@application-platform/shared-ui-theme';
\`\`\`

Add both directives to the imports of your Angular component.

## Basic usage

Provide the complete collection through \`overflowItems\` and define
the horizontal spacing through \`overflowGap\`.

\`\`\`html
<div
    themeOverflow
    #layout="themeOverflow"
    [overflowItems]="items()"
    [overflowGap]="8"
>
    <div class="fpa-overflow-measurements" aria-hidden="true" inert>
        @for (item of items(); track item.id) {
            <span
                themeOverflowMeasure
                class="navigation-item"
                [overflowPlacement]="item.placement"
            >
                {{ item.label() }}
            </span>
        }

        <span
            themeOverflowMeasure
            class="trigger-measurement"
            overflowPlacement="trigger"
        ></span>
    </div>

    @for (item of layout.visible(); track item.id) {
        <button type="button" class="navigation-item">
            {{ item.label() }}
        </button>
    }

    @if (layout.overflow().length) {
        <theme-menu [label]="moreActionsLabel()">
            <fast-svg
                themeMenuTrigger
                [name]="icons.ELLIPSIS"
                size="20"
                aria-hidden="true"
            />

            @for (item of layout.overflow(); track item.id) {
                <button themeMenuItem type="button">
                    {{ item.label() }}
                </button>
            }
        </theme-menu>
    }
</div>
\`\`\`

This example uses MenuComponent, MenuItemDirective and FastSvgComponent
for the overflow presentation. Other presentation components can be used
as well.

## OverflowDirective

### Inputs

| Input | Type | Default | Description |
| --- | --- | --- | --- |
| overflowItems | readonly T[] | Required | Complete collection in its original order. |
| overflowGap | number | 0 | Horizontal spacing between items in CSS pixels. |

### Signals

Access the calculated distribution through the exported
\`themeOverflow\` directive instance.

| Signal | Return type | Description |
| --- | --- | --- |
| visible() | readonly T[] | Items displayed directly in the container. |
| overflow() | readonly T[] | Items assigned to the overflow area. |
| ready() | boolean | Whether the distribution is available. |

Both collections are empty while required measurements are missing.
An empty input collection is immediately ready.

## OverflowMeasureDirective

The measurement directive observes the rendered border-box width
of an individual measurement element.

| Property | Type | Description |
| --- | --- | --- |
| overflowPlacement | Input | Placement preference or measurement role. Defaults to auto. |
| width() | number or null | Measured width in CSS pixels, or null before measurement. |

## Placement

The \`overflowPlacement\` input controls how individual items participate
in the distribution.

| Value | Behavior |
| --- | --- |
| auto | Display the item when sufficient space is available. |
| preferred | Prioritize the item over automatically placed items. |
| overflow | Always assign the item to the overflow area. |
| trigger | Measure the width of the overflow trigger. |

Preferred items can still move into the overflow area when space
is insufficient.

## Distribution behavior

- All items remain visible when they fit and none requires permanent overflow.
- Trigger space is reserved only when an overflow area is required.
- Preferred items are considered before automatically placed items.
- Distribution stops when the next candidate does not fit.
- Both resulting collections preserve the original item order.
- Items return to the visible area when sufficient space becomes available,
  even while the overflow menu remains closed.

## Measurement requirements

The directive requires one passive measurement element for each item
and one additional measurement element for the overflow trigger.

- Keep measurement elements in the same order as the input collection.
- Keep all measurement elements rendered, including overflowed items.
- Match the typography, padding, borders and content of the visible items.
- Match the measurement width of the trigger to its rendered width.
- Use overflowGap for horizontal spacing instead of additional item margins.
- Avoid display: none on measurement elements and their ancestors.

The shared theme provides the required layout styles through
\`fpa-overflow\`, \`fpa-overflow-measurements\` and
\`fpa-overflow-measure\`.

The directives apply the container and individual measurement classes
automatically. Apply \`fpa-overflow-measurements\` to the measurement
wrapper manually.

## Dynamic changes

The distribution updates automatically when observed dimensions change,
including changes caused by:

- Container resizing.
- Language changes and translated labels.
- Font and typography changes.
- Dynamically added or removed items.
- Changes to placement preferences or spacing.

When ResizeObserver is unavailable, the directives perform an initial
measurement without observing subsequent size changes.

## Accessibility

Measurement elements must remain passive and hidden from assistive
technologies.

Use non-interactive elements inside a wrapper with
\`aria-hidden="true"\` and \`inert\`.

The consuming component remains responsible for accessible navigation,
keyboard interaction and focus management when items move between
presentation areas.
`
			}
		}
	},
	args: {
		usePlacement: false
	},
	argTypes: {
		usePlacement: {
			control: 'boolean',
			description: 'Enable preferred and permanent overflow placement.'
		}
	}
};

export default meta;

type Story = StoryObj<OverflowStoryHostComponent>;

export const Interactive: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Adjust the container width to move items between ' + 'the visible navigation and the overflow menu.'
			}
		}
	}
};

export const Placement: Story = {
	args: {
		usePlacement: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Contact is preferred and Settings is permanently ' + 'assigned to the overflow menu.'
			}
		}
	}
};

export const ResponsiveDistribution: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Verifies responsive item distribution when the container ' + 'shrinks and expands without opening the overflow menu.'
			}
		}
	},
	play: async ({ canvas, canvasElement, globals, step }) => {
		const local = expectedText(globals);

		const slider = await canvas.findByRole('slider', {
			name: local('Maximum container width', 'Maximale Containerbreite')
		});

		const navigation = canvasElement.querySelector<HTMLElement>('.overflow-navigation');

		if (!navigation) {
			throw new Error('Overflow navigation not found.');
		}

		const container = within(navigation);

		const triggerName = local('More actions', 'Weitere Aktionen');

		const getVisibleItems = (): HTMLButtonElement[] =>
			Array.from(navigation.querySelectorAll<HTMLButtonElement>('button.overflow-navigation-item'));

		await step('Expand the navigation container', async () => {
			await fireEvent.input(slider, {
				target: { value: '1100' }
			});

			await waitFor(async () => {
				await expect(getVisibleItems().length).toBeGreaterThan(1);
			});
		});

		const initialItems = getVisibleItems().map((item) => item.textContent.trim());

		await step('Reduce the container to the trigger width', async () => {
			await fireEvent.input(slider, {
				target: { value: '44' }
			});

			await waitFor(async () => {
				await expect(getVisibleItems()).toHaveLength(0);

				await expect(container.getByRole('button', { name: triggerName })).toBeVisible();
			});
		});

		await step('Keep the overflow menu closed', async () => {
			await expect(container.getByRole('button', { name: triggerName })).toHaveAttribute('aria-expanded', 'false');
		});

		await step('Restore items when the container expands', async () => {
			await fireEvent.input(slider, {
				target: { value: '1100' }
			});

			await waitFor(async () => {
				const restoredItems = getVisibleItems().map((item) => item.textContent.trim());

				await expect(restoredItems).toEqual(initialItems);
			});
		});

		await step('Avoid horizontal overflow', async () => {
			await waitFor(async () => {
				await expect(navigation.scrollWidth).toBeLessThanOrEqual(navigation.clientWidth + 1);
			});
		});
	}
};

export const PlacementBehavior: Story = {
	args: {
		usePlacement: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Verifies preferred placement and permanently ' + 'overflowed items across different container widths.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const slider = await canvas.findByRole('slider', {
			name: local('Maximum container width', 'Maximale Containerbreite')
		});

		const navigation = canvasElement.querySelector<HTMLElement>('.overflow-navigation');

		if (!navigation) {
			throw new Error('Overflow navigation not found.');
		}

		const container = within(navigation);

		const triggerName = local('More actions', 'Weitere Aktionen');
		const contactName = local('Contact', 'Kontakt');
		const settingsName = local('Settings', 'Einstellungen');

		await step('Expand the container', async () => {
			await fireEvent.input(slider, {
				target: { value: '1100' }
			});

			await waitFor(async () => {
				await expect(container.getByRole('button', { name: contactName })).toBeVisible();
			});
		});

		await step('Keep permanently overflowed items hidden', async () => {
			await expect(container.queryByRole('button', { name: settingsName })).not.toBeInTheDocument();

			await expect(container.getByRole('button', { name: triggerName })).toBeVisible();
		});

		await step('Display permanently overflowed items in the menu', async () => {
			const trigger = container.getByRole('button', {
				name: triggerName
			});

			await userEvent.click(trigger);

			const settings = await body.findByRole('button', {
				name: settingsName
			});

			await waitFor(async () => {
				await expect(settings).toBeVisible();
			});

			await userEvent.keyboard('{Escape}');

			await waitFor(async () => {
				await expect(trigger).toHaveAttribute('aria-expanded', 'false');
			});
		});

		await step('Prioritize contact when space becomes limited', async () => {
			const contact = container.getByRole('button', {
				name: contactName
			});

			const trigger = container.getByRole('button', {
				name: triggerName
			});

			const gap = Number.parseFloat(getComputedStyle(navigation).columnGap);

			const requiredWidth = Math.ceil(contact.getBoundingClientRect().width + trigger.getBoundingClientRect().width + gap);

			await fireEvent.input(slider, {
				target: { value: String(requiredWidth) }
			});

			await waitFor(async () => {
				await expect(container.getByRole('button', { name: contactName })).toBeVisible();

				await expect(navigation.querySelectorAll('button.overflow-navigation-item')).toHaveLength(1);
			});
		});

		await step('Move preferred items into overflow when necessary', async () => {
			await fireEvent.input(slider, {
				target: { value: '44' }
			});

			await waitFor(async () => {
				await expect(container.queryByRole('button', { name: contactName })).not.toBeInTheDocument();
			});

			const trigger = container.getByRole('button', {
				name: triggerName
			});

			await userEvent.click(trigger);

			await waitFor(async () => {
				await expect(body.getByRole('button', { name: contactName })).toBeVisible();

				await expect(body.getByRole('button', { name: settingsName })).toBeVisible();
			});

			await userEvent.keyboard('{Escape}');
		});
	}
};
