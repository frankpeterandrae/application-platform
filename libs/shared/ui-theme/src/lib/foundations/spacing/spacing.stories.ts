/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';

type SpacingMode = 'scale' | 'margin' | 'padding' | 'gap' | 'responsive';

interface SpacingValue {
	suffix: string;
	value: string;
}

interface SpacingVariant {
	name: string;
	prefix: string;
	property: string;
}

const SPACING_VALUES: SpacingValue[] = [
	{ suffix: '0', value: '0' },
	{ suffix: '05', value: '0.5rem' },
	{ suffix: '075', value: '0.75rem' },
	{ suffix: '1', value: '1rem' },
	{ suffix: '15', value: '1.5rem' },
	{ suffix: '2', value: '2rem' },
	{ suffix: '3', value: '3rem' },
	{ suffix: '4', value: '4rem' }
];

const MARGIN_VARIANTS: SpacingVariant[] = [
	{ name: 'All', prefix: 'm', property: 'margin' },
	{ name: 'Top', prefix: 'mt', property: 'margin-top' },
	{ name: 'Bottom', prefix: 'mb', property: 'margin-bottom' },
	{ name: 'Left', prefix: 'ml', property: 'margin-left' },
	{ name: 'Right', prefix: 'mr', property: 'margin-right' },
	{ name: 'Horizontal', prefix: 'mx', property: 'margin-left / margin-right' },
	{ name: 'Vertical', prefix: 'my', property: 'margin-top / margin-bottom' },
	{ name: 'Block', prefix: 'mbl', property: 'margin-block' }
];

const PADDING_VARIANTS: SpacingVariant[] = [
	{ name: 'All', prefix: 'p', property: 'padding' },
	{ name: 'Top', prefix: 'pt', property: 'padding-top' },
	{ name: 'Bottom', prefix: 'pb', property: 'padding-bottom' },
	{ name: 'Left', prefix: 'pl', property: 'padding-left' },
	{ name: 'Right', prefix: 'pr', property: 'padding-right' },
	{ name: 'Horizontal', prefix: 'px', property: 'padding-left / padding-right' },
	{ name: 'Vertical', prefix: 'py', property: 'padding-top / padding-bottom' }
];

@Component({
	selector: 'theme-spacing-catalog-story',
	imports: [NgTemplateOutlet],
	template: `
		@switch (mode()) {
			@case ('scale') {
				@for (spacing of values; track spacing.suffix) {
					<div class="spacing-entry fpa-mb-1">
						<code> {{ spacing.suffix }} · {{ spacing.value }} </code>

						<div class="spacing-track">
							<div class="spacing-bar" [class]="'fpa-pl-' + spacing.suffix"></div>
						</div>
					</div>
				}
			}

			@case ('margin') {
				<ng-container *ngTemplateOutlet="spacingCatalog" />
			}

			@case ('padding') {
				<ng-container *ngTemplateOutlet="spacingCatalog" />
			}

			@case ('gap') {
				<div class="spacing-grid">
					@for (spacing of values; track spacing.suffix) {
						<div class="spacing-card">
							<code> .fpa-gap-{{ spacing.suffix }} </code>

							<small>{{ spacing.value }}</small>

							<div class="spacing-stage">
								<div class="gap-example fpa-flex fpa-flex-wrap" [class]="'fpa-gap-' + spacing.suffix">
									@for (item of items; track item) {
										<div class="spacing-content">
											{{ item }}
										</div>
									}
								</div>
							</div>
						</div>
					}
				</div>
			}

			@case ('responsive') {
				<div class="fpa-flex fpa-flex-column fpa-gap-2">
					<div>
						<code> .fpa-p-05 .fpa-p-md-1 .fpa-p-lg-2 </code>

						<div class="spacing-stage fpa-mt-05">
							<div
								class="padding-example
									fpa-p-05 fpa-p-md-1 fpa-p-lg-2"
							>
								<div class="spacing-content">A</div>
							</div>
						</div>
					</div>

					<div>
						<code> .fpa-m-05 .fpa-m-md-1 .fpa-m-lg-2 </code>

						<div class="spacing-stage fpa-mt-05">
							<div class="margin-example">
								<div
									class="spacing-content
										fpa-m-05 fpa-m-md-1 fpa-m-lg-2"
								>
									A
								</div>
							</div>
						</div>
					</div>

					<div>
						<code> .fpa-gap-05 .fpa-gap-md-1 .fpa-gap-lg-2 </code>

						<div class="spacing-stage fpa-mt-05">
							<div
								class="gap-example fpa-flex fpa-flex-wrap
									fpa-gap-05 fpa-gap-md-1 fpa-gap-lg-2"
							>
								@for (item of items; track item) {
									<div class="spacing-content">
										{{ item }}
									</div>
								}
							</div>
						</div>
					</div>
				</div>
			}
		}

		<ng-template #spacingCatalog>
			@for (variant of visibleVariants(); track variant.prefix) {
				<section class="spacing-section">
					<div class="h5">{{ variant.name }}</div>
					<code>{{ variant.property }}</code>

					<div class="spacing-grid fpa-mt-1">
						@for (spacing of values; track spacing.suffix) {
							<div class="spacing-card">
								<code> .fpa-{{ variant.prefix }}-{{ spacing.suffix }} </code>

								<small>{{ spacing.value }}</small>

								<div class="spacing-stage">
									@if (mode() === 'padding') {
										<div class="padding-example" [class]="utilityClass(variant, spacing)">
											<div class="spacing-content">A</div>
										</div>
									} @else {
										<div class="margin-example">
											<div class="spacing-content" [class]="utilityClass(variant, spacing)">A</div>
										</div>
									}
								</div>
							</div>
						}
					</div>
				</section>
			}
		</ng-template>
	`,
	styles: `
		:host {
			display: block;
			padding: 1rem;
			background: var(--fpa-surface);
			color: var(--fpa-text);
		}

		.spacing-section + .spacing-section {
			margin-top: 2rem;
			padding-top: 1rem;
			border-top: 1px solid var(--fpa-border);
		}

		.spacing-grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
			gap: 1rem;
		}

		.spacing-card {
			display: flex;
			flex-direction: column;
			gap: 0.5rem;
			min-width: 0;
			padding: 0.75rem;
			border: 1px solid var(--fpa-border);
			border-radius: 0.5rem;
		}

		.spacing-stage {
			display: flex;
			align-items: center;
			justify-content: center;
			flex: 1;
			min-height: 12rem;
			overflow: auto;
			background: var(--fpa-raised);
		}

		.spacing-content {
			display: grid;
			place-items: center;
			flex-shrink: 0;
			width: 3rem;
			height: 3rem;
			background: var(--fpa-primary);
			color: var(--fpa-on-accent);
		}

		.padding-example {
			background: color-mix(in srgb, var(--fpa-success) 30%, var(--fpa-surface));
			outline: 1px dashed var(--fpa-success);
		}

		.margin-example {
			display: flow-root;
			background: color-mix(in srgb, var(--fpa-warning) 30%, var(--fpa-surface));
			outline: 1px dashed var(--fpa-warning);
		}

		.gap-example {
			background: color-mix(in srgb, var(--fpa-info) 30%, var(--fpa-surface));
			outline: 1px dashed var(--fpa-info);
		}

		.spacing-entry {
			display: grid;
			grid-template-columns: minmax(7rem, 10rem) 1fr;
			align-items: center;
			gap: 1rem;
		}

		.spacing-track {
			display: flex;
			align-items: center;
			min-height: 2rem;
			background: var(--fpa-raised);
		}

		.spacing-bar {
			height: 1.5rem;
			background: var(--fpa-primary);
		}

		code {
			overflow-wrap: anywhere;
		}
	`
})
class SpacingCatalogStoryComponent {
	public readonly mode = input<SpacingMode>('scale');
	public readonly variant = input('all');

	protected readonly values = SPACING_VALUES;
	protected readonly items = ['A', 'B', 'C'];

	protected readonly visibleVariants = computed(() => {
		const variants = this.mode() === 'margin' ? MARGIN_VARIANTS : PADDING_VARIANTS;

		const selected = this.variant();

		return selected === 'all' ? variants : variants.filter(({ prefix }) => prefix === selected);
	});

	protected utilityClass(variant: SpacingVariant, spacing: SpacingValue): string {
		return `fpa-${variant.prefix}-${spacing.suffix}`;
	}
}

const meta: Meta<SpacingCatalogStoryComponent> = {
	title: 'Foundations/Spacing',
	component: SpacingCatalogStoryComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded'
	},
	args: {
		variant: 'all'
	},
	argTypes: {
		mode: {
			control: false
		},
		variant: {
			control: false
		}
	}
};

export default meta;

type Story = StoryObj<SpacingCatalogStoryComponent>;

export const Scale: Story = {
	args: {
		mode: 'scale'
	}
};

export const Margin: Story = {
	args: {
		mode: 'margin'
	},
	argTypes: {
		variant: {
			control: 'select',
			options: ['all', ...MARGIN_VARIANTS.map(({ prefix }) => prefix)],
			description: 'Filter the displayed margin variants.'
		}
	}
};

export const Padding: Story = {
	args: {
		mode: 'padding'
	},
	argTypes: {
		variant: {
			control: 'select',
			options: ['all', ...PADDING_VARIANTS.map(({ prefix }) => prefix)],
			description: 'Filter the displayed padding variants.'
		}
	}
};

export const Gap: Story = {
	args: {
		mode: 'gap'
	}
};

export const Responsive: Story = {
	args: {
		mode: 'responsive'
	}
};
