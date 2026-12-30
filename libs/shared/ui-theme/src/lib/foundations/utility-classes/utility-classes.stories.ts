/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
import { translateSignal } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';

type UtilityMode = 'display' | 'visibility' | 'positioning' | 'cursors' | 'buttons' | 'image' | 'links' | 'containers';

const EXAMPLE_SVG = `
	<svg
		xmlns="http://www.w3.org/2000/svg"
		width="640"
		height="360"
		viewBox="0 0 640 360"
	>
		<rect width="640" height="360" fill="#263238"/>
		<circle cx="480" cy="90" r="40" fill="#ffd180"/>
		<path
			d="M0 360 L180 100 L360 360 Z"
			fill="#78909c"
		/>
		<path
			d="M220 360 L440 160 L640 360 Z"
			fill="#546e7a"
		/>
	</svg>
`;
const EXAMPLE_IMAGE = `data:image/svg+xml,${encodeURIComponent(EXAMPLE_SVG)}`;

@Component({
	selector: 'theme-utility-catalog-story',
	template: `
		@switch (mode()) {
			@case ('display') {
				<section class="utility-section">
					<code>display: inline</code>

					<div class="utility-frame fpa-mt-05">
						@for (item of items; track item) {
							<span class="inline-item">{{ item }}</span>
						}
					</div>
				</section>

				<section class="utility-section">
					<code>.fpa-block</code>

					<div class="utility-frame fpa-mt-05">
						@for (item of items; track item) {
							<span class="inline-item fpa-block">
								{{ item }}
							</span>
						}
					</div>
				</section>
			}

			@case ('visibility') {
				<code>.fpa-visibility-hidden</code>

				<div class="utility-frame fpa-flex fpa-gap-1 fpa-mt-1">
					@for (item of items; track item) {
						<div class="visibility-slot fpa-flex-1">
							<div class="utility-item" [class.fpa-visibility-hidden]="hidden() && item === 'B'">
								{{ item }}
							</div>
						</div>
					}
				</div>
			}

			@case ('positioning') {
				<section class="utility-section">
					<code>.fpa-pos-rel</code>

					<div class="utility-frame fpa-mt-05">
						<div class="utility-item fpa-pos-rel relative-item">A</div>
					</div>
				</section>

				<section class="utility-section">
					<code> .fpa-pos-rel + .fpa-pos-abs </code>

					<div
						class="utility-frame fpa-pos-rel
							position-frame fpa-mt-05"
					>
						<div class="utility-item">A</div>

						<div
							class="utility-item fpa-pos-abs
								absolute-item"
						>
							B
						</div>
					</div>
				</section>

				<section class="utility-section">
					<code>.fpa-pos-fix</code>

					<div class="fixed-frame fpa-mt-05">
						<div class="utility-item fpa-pos-fix fixed-item">A</div>
					</div>
				</section>
			}

			@case ('cursors') {
				<div class="utility-grid">
					@for (cursor of cursors; track cursor) {
						<div class="utility-card">
							<code>.fpa-cursor-{{ cursor }}</code>

							<div class="utility-item cursor-example" [class]="'fpa-cursor-' + cursor">
								{{ cursor }}
							</div>
						</div>
					}
				</div>
			}

			@case ('buttons') {
				<div class="utility-grid">
					<div class="utility-card">
						<code>button</code>

						<div class="utility-frame">
							<button type="button">
								{{ actionLabel() }}
							</button>
						</div>
					</div>

					<div class="utility-card">
						<code>.fpa-button-no-style</code>

						<div class="utility-frame">
							<button type="button" class="fpa-button-no-style">
								{{ actionLabel() }}
							</button>
						</div>
					</div>
				</div>
			}

			@case ('image') {
				<code>.fpa-responsive-image</code>

				<div class="utility-frame fpa-mt-1" [style.width.px]="imageWidth()">
					<img class="fpa-responsive-image" [src]="imageSource" [alt]="imageLabel()" width="640" height="360" />
				</div>

				<small class="fpa-block fpa-mt-05"> {{ imageWidth() }}px </small>
			}

			@case ('links') {
				<div class="utility-grid">
					<div class="utility-card">
						<code>a</code>

						<a href="#link-example-target">
							{{ linkLabel() }}
						</a>
					</div>

					<div class="utility-card">
						<code>.fpa-link</code>

						<a href="#link-example-target" class="fpa-link">
							{{ linkLabel() }}
						</a>
					</div>
				</div>

				<div id="link-example-target" class="utility-frame fpa-mt-1">
					{{ linkTargetLabel() }}
				</div>
			}

			@case ('containers') {
				<section class="utility-section">
					<code>.fpa-content</code>

					<div class="container-frame fpa-mt-05">
						<div class="fpa-content">
							<div class="utility-item">A</div>

							<div class="utility-item fpa-flex-1">B</div>

							<div class="utility-item">C</div>
						</div>
					</div>
				</section>

				<section class="utility-section">
					<code>.fpa-width-100</code>

					<div class="utility-frame fpa-mt-05">
						<div class="utility-item fpa-width-100">100%</div>
					</div>
				</section>

				<section class="utility-section">
					<code>box-sizing: content-box</code>

					<div class="utility-frame fpa-mt-05">
						<div class="box-example content-box-example">128px</div>
					</div>
				</section>

				<section class="utility-section">
					<code>.fpa-border-box</code>

					<div class="utility-frame fpa-mt-05">
						<div class="box-example fpa-border-box">128px</div>
					</div>
				</section>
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

		.utility-section + .utility-section {
			margin-top: 2rem;
		}

		.utility-grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
			gap: 1rem;
		}

		.utility-card {
			display: flex;
			flex-direction: column;
			gap: 0.75rem;
			min-width: 0;
			padding: 1rem;
			border: 1px solid var(--fpa-border);
			border-radius: 0.5rem;
		}

		.utility-frame {
			max-width: 100%;
			padding: 1rem;
			border: 1px dashed var(--fpa-border);
			background: var(--fpa-raised);
		}

		.utility-item {
			display: grid;
			place-items: center;
			min-height: 3rem;
			padding: 0.5rem;
			background: var(--fpa-primary);
			color: var(--fpa-on-accent);
		}

		.inline-item {
			padding: 0.25rem 0.5rem;
			background: var(--fpa-primary);
			color: var(--fpa-on-accent);
			border: 1px solid var(--fpa-on-accent);
		}

		.visibility-slot {
			min-width: 0;
			border: 1px dashed var(--fpa-border);
		}

		.position-frame {
			min-height: 10rem;
		}

		.relative-item {
			width: 5rem;
			left: 1rem;
			top: 0.5rem;
		}

		.absolute-item {
			top: 50%;
			right: 1rem;
			width: 5rem;
		}

		.fixed-frame {
			transform: translateZ(0);
			position: relative;
			min-height: 8rem;
			border: 1px dashed var(--fpa-border);
			background: var(--fpa-raised);
		}

		.fixed-item {
			right: 1rem;
			bottom: 1rem;
			width: 5rem;
		}

		.cursor-example {
			min-height: 6rem;
		}

		button {
			color: inherit;
			font: inherit;
			padding: 0.5rem 1rem;
		}

		.container-frame {
			height: 16rem;
			border: 1px dashed var(--fpa-border);
		}

		.box-example {
			width: 128px;
			padding: 1rem;
			border: 2px solid var(--fpa-border);
			background: var(--fpa-primary);
			color: var(--fpa-on-accent);
			text-align: center;
		}

		.content-box-example {
			box-sizing: content-box;
		}

		code {
			overflow-wrap: anywhere;
		}
	`
})
class UtilityCatalogStoryComponent {
	public readonly mode = input<UtilityMode>('display');
	public readonly hidden = input(true);
	public readonly imageWidth = input(320);

	protected readonly items = ['A', 'B', 'C'];
	protected readonly cursors = ['pointer', 'not-allowed'];
	protected readonly imageSource = EXAMPLE_IMAGE;

	protected readonly actionLabel = translateSignal('storybook.utilityClasses.action');

	protected readonly imageLabel = translateSignal('storybook.utilityClasses.image');

	protected readonly linkLabel = translateSignal('storybook.utilityClasses.link');

	protected readonly linkTargetLabel = translateSignal('storybook.utilityClasses.linkTarget');
}

const meta: Meta<UtilityCatalogStoryComponent> = {
	title: 'Foundations/Utility Classes',
	component: UtilityCatalogStoryComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded'
	},
	args: {
		hidden: true,
		imageWidth: 320
	},
	argTypes: {
		mode: {
			control: false
		},
		hidden: {
			control: false
		},
		imageWidth: {
			control: false
		}
	}
};

export default meta;

type Story = StoryObj<UtilityCatalogStoryComponent>;

export const Display: Story = {
	args: {
		mode: 'display'
	}
};

export const Visibility: Story = {
	args: {
		mode: 'visibility'
	},
	argTypes: {
		hidden: {
			control: 'boolean',
			description: 'Hide the middle item.'
		}
	}
};

export const Positioning: Story = {
	args: {
		mode: 'positioning'
	}
};

export const Cursors: Story = {
	args: {
		mode: 'cursors'
	}
};

export const Buttons: Story = {
	args: {
		mode: 'buttons'
	}
};

export const ResponsiveImage: Story = {
	args: {
		mode: 'image'
	},
	argTypes: {
		imageWidth: {
			control: {
				type: 'range',
				min: 160,
				max: 640,
				step: 16
			},
			description: 'Width of the image container in pixels.'
		}
	}
};

export const Links: Story = {
	args: {
		mode: 'links'
	}
};

export const Containers: Story = {
	args: {
		mode: 'containers'
	}
};
