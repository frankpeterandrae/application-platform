/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { afterNextRender, Component, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';

interface ColorEntry {
	name: string;
	token?: string;
	cssClass?: string;
}

interface ColorGroup {
	title: string;
	colors: ColorEntry[];
}

// eslint-disable-next-line jsdoc/require-jsdoc
function token(name: string): ColorEntry {
	return {
		name,
		token: `--fpa-${name}`
	};
}

// eslint-disable-next-line jsdoc/require-jsdoc
function utility(name: string): ColorEntry {
	return {
		name,
		cssClass: `fpa-bg-${name}`
	};
}

const SEMANTIC_COLORS: ColorGroup = {
	title: 'Semantic Colors',
	colors: ['primary', 'info', 'success', 'warning', 'danger'].map(token)
};

const SURFACE_COLORS: ColorGroup = {
	title: 'Surface Colors',
	colors: ['background', 'surface', 'raised', 'border'].map(token)
};

const TEXT_COLORS: ColorGroup = {
	title: 'Text Colors',
	colors: ['text', 'accent-text', 'on-accent', 'disabled-text'].map(token)
};

const INTERACTION_COLORS: ColorGroup = {
	title: 'Interaction States',
	colors: ['hover', 'active', 'focus', 'disabled', 'state-mix'].map(token)
};

const EXPLICIT_COLORS: ColorGroup = {
	title: 'Explicit Colors',
	colors: ['light-surface', 'light-raised', 'dark-surface', 'dark-raised', 'dark-text'].map(token)
};

const UTILITY_COLORS: ColorGroup = {
	title: 'Color Utilities',
	colors: [
		'main-band-highlight',
		'main-band',
		'danger',
		'default',
		'dark-shades-highlight',
		'dark-shades',
		'info',
		'light-shades-highlight',
		'light-shades',
		'primary',
		'light-accent-highlight',
		'light-accent',
		'dark-accent-highlight',
		'dark-accent',
		'success',
		'warning'
	].map(utility)
};

const COLOR_FAMILIES = ['light-shades', 'light-accent', 'main-band', 'dark-accent', 'dark-shades'];

const VARIANT_COLORS: ColorGroup[] = COLOR_FAMILIES.map((name) => ({
	title: name,
	colors: [
		...Array.from({ length: 9 }, (_, index) => utility(`${name}-t${9 - index}`)),
		utility(name),
		...Array.from({ length: 9 }, (_, index) => utility(`${name}-s${index + 1}`))
	]
}));

@Component({
	selector: 'theme-color-catalog-story',
	template: `
		@for (group of groups(); track group.title) {
			<section class="color-group">
				<div class="h5">{{ group.title }}</div>

				<div class="color-grid">
					@for (color of group.colors; track color.name) {
						<div class="color-entry">
							<div
								class="color-swatch"
								[class]="color.cssClass ?? ''"
								[style.background-color]="color.token ? 'var(' + color.token + ')' : null"
								[attr.data-color]="color.name"
								aria-hidden="true"
							></div>

							<code>
								{{ color.token ?? color.cssClass }}
							</code>

							<small>
								{{ values()[color.name] ?? '—' }}
							</small>
						</div>
					}
				</div>
			</section>
		}
	`,
	styles: `
		:host {
			display: block;
			color: var(--fpa-text);
			background: var(--fpa-surface);
			padding: 1rem;
		}

		.color-group + .color-group {
			margin-top: 2rem;
		}

		.color-grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
			gap: 1rem;
			margin-top: 1rem;
		}

		.color-entry {
			display: flex;
			flex-direction: column;
			gap: 0.25rem;
			min-width: 0;
		}

		.color-swatch {
			height: 4rem;
			border: 1px solid var(--fpa-border);
			border-radius: 0.5rem;
		}

		code,
		small {
			overflow-wrap: anywhere;
		}
	`
})
class ColorCatalogStoryComponent {
	private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly destroyRef = inject(DestroyRef);

	public readonly groups = input<ColorGroup[]>([]);

	protected readonly values = signal<Record<string, string>>({});

	constructor() {
		afterNextRender(() => {
			const document = this.elementRef.nativeElement.ownerDocument;
			const window = document.defaultView;

			if (!window) {
				return;
			}

			const update = (): void => {
				this.updateValues();
			};

			const observer = new MutationObserver(update);

			observer.observe(document.documentElement, {
				attributes: true,
				attributeFilter: ['data-theme-mode']
			});

			observer.observe(document.head, {
				childList: true,
				subtree: true,
				characterData: true
			});

			const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

			mediaQuery.addEventListener('change', update);

			this.destroyRef.onDestroy(() => {
				observer.disconnect();
				mediaQuery.removeEventListener('change', update);
			});

			update();
		});
	}

	private updateValues(): void {
		const host = this.elementRef.nativeElement;
		const window = host.ownerDocument.defaultView;

		if (!window) {
			return;
		}

		const values: Record<string, string> = {};

		for (const element of host.querySelectorAll<HTMLElement>('[data-color]')) {
			const name = element.dataset['color'];

			if (name) {
				values[name] = window.getComputedStyle(element).backgroundColor;
			}
		}

		this.values.set(values);
	}
}

const meta: Meta<ColorCatalogStoryComponent> = {
	title: 'Foundations/Colors',
	component: ColorCatalogStoryComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded',
		controls: {
			disable: true
		}
	},
	argTypes: {
		groups: {
			control: false
		}
	}
};

export default meta;

type Story = StoryObj<ColorCatalogStoryComponent>;

export const SemanticColors: Story = {
	args: {
		groups: [SEMANTIC_COLORS]
	}
};

export const SurfaceColors: Story = {
	args: {
		groups: [SURFACE_COLORS]
	}
};

export const TextColors: Story = {
	args: {
		groups: [TEXT_COLORS]
	}
};

export const InteractionStates: Story = {
	args: {
		groups: [INTERACTION_COLORS]
	}
};

export const ExplicitColors: Story = {
	args: {
		groups: [EXPLICIT_COLORS]
	}
};

export const ColorUtilities: Story = {
	args: {
		groups: [UTILITY_COLORS]
	}
};

export const TintsAndShades: Story = {
	args: {
		groups: VARIANT_COLORS
	}
};
