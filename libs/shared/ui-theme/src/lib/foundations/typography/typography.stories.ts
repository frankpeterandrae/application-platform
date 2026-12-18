/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
import { translateSignal } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';

type TypographyMode = 'headings' | 'body' | 'weights' | 'italic' | 'characters' | 'transformations' | 'alignment';

const HEADINGS = [
	{ name: 'Heading 1', cssClass: 'h1', size: '3rem' },
	{ name: 'Heading 2', cssClass: 'h2', size: '2.25rem' },
	{ name: 'Heading 3', cssClass: 'h3', size: '1.875rem' },
	{ name: 'Heading 4', cssClass: 'h4', size: '1.5rem' },
	{ name: 'Heading 5', cssClass: 'h5', size: '1.25rem' },
	{ name: 'Heading 6', cssClass: 'h6', size: '1rem' }
];

const BODY_STYLES = [
	{ cssClass: 'fpa-lead', size: '1.25rem' },
	{ cssClass: 'fpa-paragraph', size: '1rem' },
	{ cssClass: 'fpa-small', size: '0.875rem' },
	{ cssClass: 'fpa-tiny', size: '0.75rem' }
];

const FONT_WEIGHTS = [
	{ name: 'thin', weight: 100 },
	{ name: 'extra-light', weight: 200 },
	{ name: 'light', weight: 300 },
	{ name: 'normal', weight: 400 },
	{ name: 'medium', weight: 500 },
	{ name: 'semi-bold', weight: 600 },
	{ name: 'bold', weight: 700 },
	{ name: 'extra-bold', weight: 800 },
	{ name: 'black', weight: 900 },
	{ name: 'extra-black', weight: 950 }
];

@Component({
	selector: 'theme-typography-catalog-story',
	template: `
		@switch (mode()) {
			@case ('headings') {
				@for (heading of headings; track heading.cssClass) {
					<div class="typography-entry">
						<code> .{{ heading.cssClass }} · {{ heading.size }} </code>

						<div [class]="heading.cssClass">
							{{ sampleText() }}
						</div>
					</div>
				}
			}

			@case ('body') {
				@for (style of bodyStyles; track style.cssClass) {
					<div class="typography-entry">
						<code> .{{ style.cssClass }} · {{ style.size }} </code>

						<div [class]="style.cssClass">
							{{ sampleParagraph() }}
						</div>
					</div>
				}
			}

			@case ('weights') {
				@for (weight of weights; track weight.weight) {
					<div class="typography-entry">
						<code> .fpa-font-weight-{{ weight.name }} · {{ weight.weight }} </code>

						<div class="font-sample" [class]="'fpa-font-weight-' + weight.name">
							{{ sampleText() }}
						</div>
					</div>
				}
			}

			@case ('italic') {
				@for (weight of availableWeights; track weight.weight) {
					<div class="typography-entry">
						<code>
							.fpa-font-weight-{{ weight.name }}
							.fpa-italic
						</code>

						<div class="font-sample fpa-italic" [class]="'fpa-font-weight-' + weight.name">
							{{ sampleText() }}
						</div>
					</div>
				}
			}

			@case ('characters') {
				<div class="character-sample">
					<div class="h1">Aa Bb Cc Dd Ee</div>

					<div class="font-sample">ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>

					<div class="font-sample">abcdefghijklmnopqrstuvwxyz</div>

					<div class="font-sample">0123456789</div>

					<div class="font-sample">Ä Ö Ü ä ö ü ß</div>

					<div class="font-sample">! ? § $ % &amp; / ( ) = + − € @</div>
				</div>
			}

			@case ('transformations') {
				@for (style of transformations; track style) {
					<div class="typography-entry">
						<code>.{{ style }}</code>

						<div [class]="style">
							{{ sampleText() }}
						</div>
					</div>
				}
			}

			@case ('alignment') {
				@for (style of alignments; track style) {
					<div class="typography-entry">
						<code>.{{ style }}</code>

						<div [class]="style">
							{{ sampleText() }}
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

		.typography-entry {
			padding: 1rem 0;
			border-bottom: 1px solid var(--fpa-border);
		}

		.typography-entry:last-child {
			border-bottom: 0;
		}

		.typography-entry code {
			display: block;
			margin-bottom: 0.5rem;
			overflow-wrap: anywhere;
		}

		.font-sample {
			font-size: 1.5rem;
			line-height: 1.5;
			overflow-wrap: anywhere;
		}

		.character-sample {
			display: flex;
			flex-direction: column;
			gap: 1rem;
		}
	`
})
class TypographyCatalogStoryComponent {
	public readonly mode = input<TypographyMode>('headings');

	protected readonly sampleText = translateSignal('storybook.typography.sampleText');

	protected readonly sampleParagraph = translateSignal('storybook.typography.sampleParagraph');

	protected readonly headings = HEADINGS;
	protected readonly bodyStyles = BODY_STYLES;
	protected readonly weights = FONT_WEIGHTS;

	protected readonly availableWeights = FONT_WEIGHTS.filter(({ weight }) => [100, 300, 400, 700, 900].includes(weight));

	protected readonly transformations = ['fpa-text-uppercase', 'fpa-text-lowercase', 'fpa-text-capitalize'];

	protected readonly alignments = ['fpa-text-start', 'fpa-text-center', 'fpa-text-end', 'fpa-text-left', 'fpa-text-right'];
}

const meta: Meta<TypographyCatalogStoryComponent> = {
	title: 'Foundations/Typography',
	component: TypographyCatalogStoryComponent,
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

type Story = StoryObj<TypographyCatalogStoryComponent>;

export const Headings: Story = {
	args: {
		mode: 'headings'
	}
};

export const BodyText: Story = {
	args: {
		mode: 'body'
	}
};

export const FontWeights: Story = {
	args: {
		mode: 'weights'
	}
};

export const Italic: Story = {
	args: {
		mode: 'italic'
	}
};

export const CharacterSet: Story = {
	args: {
		mode: 'characters'
	}
};

export const TextTransformations: Story = {
	args: {
		mode: 'transformations'
	}
};

export const TextAlignment: Story = {
	args: {
		mode: 'alignment'
	}
};
