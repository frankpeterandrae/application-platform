/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';

type LayoutMode = 'flex' | 'grid' | 'grid-spans' | 'responsive' | 'dimensions';

type FlexDirection = 'row' | 'column' | 'row-reverse' | 'column-reverse';

type FlexJustify = 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';

type FlexAlign = 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';

@Component({
	selector: 'theme-layout-catalog-story',
	template: `
		@switch (mode()) {
			@case ('flex') {
				<code>{{ flexClasses() }}</code>

				<div class="layout-frame flex-example fpa-mt-1" [class]="flexClasses()">
					@for (item of items; track item) {
						<div class="layout-item">{{ item }}</div>
					}
				</div>
			}

			@case ('grid') {
				<code>{{ gridClasses() }}</code>

				<div class="layout-frame fpa-mt-1" [class]="gridClasses()">
					@for (item of gridItems; track item) {
						<div class="layout-item">{{ item }}</div>
					}
				</div>
			}

			@case ('grid-spans') {
				<code>.fpa-grid-column-12 .fpa-gap-05</code>

				<div class="layout-frame fpa-grid-column-12 fpa-gap-05 fpa-mt-1">
					@for (item of spans; track item) {
						<div class="layout-item" [class]="'fpa-grid-col-end-' + item">
							{{ item }}
						</div>
					}
				</div>
			}

			@case ('responsive') {
				<code> .fpa-flex .fpa-flex-column .fpa-flex-md-row .fpa-gap-1 </code>

				<div
					class="layout-frame fpa-flex fpa-flex-column
						fpa-flex-md-row fpa-gap-1 fpa-mt-1"
				>
					@for (item of items; track item) {
						<div class="layout-item fpa-flex-1">
							{{ item }}
						</div>
					}
				</div>

				<code class="fpa-block fpa-mt-2"> .fpa-grid-column-12 </code>

				<div class="layout-frame fpa-grid-column-12 fpa-gap-05 fpa-mt-1">
					@for (item of items; track item) {
						<div
							class="layout-item
								fpa-grid-col-end-12
								fpa-grid-col-end-sm-6
								fpa-grid-col-end-lg-4"
						>
							{{ item }}
						</div>
					}
				</div>
			}

			@case ('dimensions') {
				@for (width of widths; track width) {
					<div class="fpa-mb-1">
						<code>.fpa-width-{{ width }}</code>

						<div class="layout-frame fpa-mt-05">
							<div class="layout-item dimension-item" [class]="'fpa-width-' + width">
								{{ width === 'auto' ? 'auto' : width + '%' }}
							</div>
						</div>
					</div>
				}
			}
		}
	`,
	styles: `
		:host {
			display: block;
			padding: 1rem;
			color: var(--fpa-text);
			background: var(--fpa-surface);
		}

		.layout-frame {
			padding: 0.5rem;
			border: 1px dashed var(--fpa-border);
			background: var(--fpa-raised);
		}

		.flex-example {
			min-height: 12rem;
		}

		.layout-item {
			display: grid;
			place-items: center;
			min-width: 0;
			min-height: 3rem;
			padding: 0.5rem;
			background: var(--fpa-primary);
			color: var(--fpa-on-accent);
			border-radius: 0.25rem;
			overflow-wrap: anywhere;
		}

		.dimension-item {
			display: inline-grid;
		}

		code {
			overflow-wrap: anywhere;
		}
	`
})
class LayoutCatalogStoryComponent {
	public readonly mode = input<LayoutMode>('flex');

	public readonly direction = input<FlexDirection>('row');
	public readonly justify = input<FlexJustify>('flex-start');
	public readonly align = input<FlexAlign>('center');
	public readonly wrap = input(false);

	public readonly columns = input(3);
	public readonly gap = input('1');

	protected readonly items = ['A', 'B', 'C'];
	protected readonly gridItems = [1, 2, 3, 4, 5, 6];
	protected readonly spans = [12, 6, 6, 4, 4, 4, 3, 3, 3, 3];
	protected readonly widths = ['100', '50', 'auto'];

	protected readonly flexClasses = computed(() =>
		[
			'fpa-flex',
			`fpa-flex-${this.direction()}`,
			`fpa-flex-justify-${this.justify()}`,
			`fpa-flex-align-items-${this.align()}`,
			`fpa-gap-${this.gap()}`,
			this.wrap() ? 'fpa-flex-wrap' : ''
		]
			.filter(Boolean)
			.join(' ')
	);

	protected readonly gridClasses = computed(() => `fpa-grid-column-${this.columns()} fpa-gap-${this.gap()}`);
}

const meta: Meta<LayoutCatalogStoryComponent> = {
	title: 'Foundations/Layout',
	component: LayoutCatalogStoryComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded'
	},
	args: {
		direction: 'row',
		justify: 'flex-start',
		align: 'center',
		wrap: false,
		columns: 3,
		gap: '1'
	},
	argTypes: {
		mode: {
			control: false
		},
		direction: {
			control: 'select',
			options: ['row', 'column', 'row-reverse', 'column-reverse']
		},
		justify: {
			control: 'select',
			options: ['flex-start', 'flex-end', 'center', 'space-between', 'space-around', 'space-evenly']
		},
		align: {
			control: 'select',
			options: ['stretch', 'flex-start', 'center', 'flex-end', 'baseline']
		},
		wrap: {
			control: 'boolean'
		},
		columns: {
			control: {
				type: 'range',
				min: 1,
				max: 12,
				step: 1
			}
		},
		gap: {
			control: 'select',
			options: ['0', '05', '075', '1', '15', '2', '3', '4']
		}
	}
};

export default meta;

type Story = StoryObj<LayoutCatalogStoryComponent>;

export const Flexbox: Story = {
	args: {
		mode: 'flex'
	},
	parameters: {
		controls: {
			include: ['direction', 'justify', 'align', 'wrap', 'gap']
		}
	}
};

export const Grid: Story = {
	args: {
		mode: 'grid'
	},
	parameters: {
		controls: {
			include: ['columns', 'gap']
		}
	}
};

export const GridSpans: Story = {
	args: {
		mode: 'grid-spans'
	},
	parameters: {
		controls: {
			disable: true
		}
	}
};

export const Responsive: Story = {
	args: {
		mode: 'responsive'
	},
	parameters: {
		controls: {
			disable: true
		}
	}
};

export const Dimensions: Story = {
	args: {
		mode: 'dimensions'
	},
	parameters: {
		controls: {
			disable: true
		}
	}
};
