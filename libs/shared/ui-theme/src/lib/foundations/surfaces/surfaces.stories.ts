/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';

type SurfaceMode = 'surfaces' | 'dark-surface' | 'borders' | 'themed-borders' | 'radius' | 'elevation';

const BORDER_COLORS = [
	'primary',
	'secondary',
	'secondary-hover',
	'tertiary',
	'success',
	'warning',
	'error',
	'active',
	'active-disabled',
	'info',
	'disabled',
	'divider',
	'buttonbar-border'
];

@Component({
	selector: 'theme-surface-catalog-story',
	template: `
		@switch (mode()) {
			@case ('surfaces') {
				<div class="background-example fpa-p-1">
					<code>--fpa-background</code>

					<div class="fpa-surface fpa-p-1 fpa-mt-1">
						<code>.fpa-surface</code>

						<div class="fpa-raised fpa-p-1 fpa-mt-1">
							<code>.fpa-raised</code>
						</div>
					</div>
				</div>
			}

			@case ('dark-surface') {
				<div class="fpa-surface fpa-p-1">
					<code>.fpa-surface</code>

					<div class="fpa-dark-surface fpa-mt-1">
						<div class="fpa-surface fpa-p-1">
							<code>.fpa-dark-surface</code>

							<div class="fpa-raised fpa-p-1 fpa-mt-1">
								<code>.fpa-raised</code>
							</div>
						</div>
					</div>
				</div>
			}

			@case ('borders') {
				<div class="surface-grid">
					@for (side of sides; track side) {
						<div
							class="surface-example fpa-raised fpa-p-1
								fpa-border-themed-secondary"
							[class]="'fpa-border-' + side"
						>
							<code>.fpa-border-{{ side }}</code>
						</div>
					}
				</div>
			}

			@case ('themed-borders') {
				<div class="surface-grid">
					@for (color of borderColors; track color) {
						<div class="surface-example themed-border fpa-p-1" [class]="'fpa-border-themed-' + color">
							<code> .fpa-border-themed-{{ color }} </code>
						</div>
					}
				</div>
			}

			@case ('radius') {
				<div class="surface-grid">
					@for (radius of radii; track radius.value) {
						<div class="surface-example radius-example fpa-p-1" [style.border-radius]="radius.value">
							<code>{{ radius.name }}</code>
							<div>{{ radius.value }}</div>
						</div>
					}
				</div>
			}

			@case ('elevation') {
				<div class="surface-grid fpa-p-1">
					<div class="surface-example fpa-raised fpa-p-1">
						<code>.fpa-raised</code>
					</div>

					<div
						class="surface-example fpa-raised
							fpa-box-shadow fpa-p-1"
					>
						<code>.fpa-raised .fpa-box-shadow</code>
					</div>
				</div>
			}
		}
	`,
	styles: `
		:host {
			display: block;
			padding: 1rem;
			background: var(--fpa-surface);
			color: var(--fpa-text);
		}

		.background-example {
			background: var(--fpa-background);
			color: var(--fpa-text);
			border: 1px solid var(--fpa-border);
		}

		.surface-grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
			gap: 1rem;
		}

		.surface-example {
			display: flex;
			flex-direction: column;
			justify-content: center;
			min-height: 5rem;
			min-width: 0;
		}

		.themed-border {
			border-width: 2px;
			border-style: solid;
		}

		.radius-example {
			border: 1px solid var(--fpa-border);
			background: var(--fpa-raised);
		}

		code {
			overflow-wrap: anywhere;
		}
	`
})
class SurfaceCatalogStoryComponent {
	public readonly mode = input<SurfaceMode>('surfaces');

	protected readonly sides = ['top', 'right', 'bottom', 'left'];

	protected readonly borderColors = BORDER_COLORS;

	protected readonly radii = [
		{ name: 'None', value: '0' },
		{ name: '$border-radius-small', value: '0.25rem' },
		{ name: '$border-radius', value: '0.5rem' }
	];
}

const meta: Meta<SurfaceCatalogStoryComponent> = {
	title: 'Foundations/Surfaces',
	component: SurfaceCatalogStoryComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded',
		controls: {
			disable: true
		}
	},
	argTypes: {
		mode: {
			control: false
		}
	}
};

export default meta;

type Story = StoryObj<SurfaceCatalogStoryComponent>;

export const SurfaceHierarchy: Story = {
	args: {
		mode: 'surfaces'
	}
};

export const DarkSurface: Story = {
	args: {
		mode: 'dark-surface'
	}
};

export const Borders: Story = {
	args: {
		mode: 'borders'
	}
};

export const ThemedBorders: Story = {
	args: {
		mode: 'themed-borders'
	}
};

export const BorderRadius: Story = {
	args: {
		mode: 'radius'
	}
};

export const Elevation: Story = {
	args: {
		mode: 'elevation'
	}
};
