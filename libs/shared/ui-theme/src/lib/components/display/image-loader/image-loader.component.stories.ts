/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input, linkedSignal } from '@angular/core';
import { translateSignal } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { ImageLoaderComponent } from './image-loader.component';

const exampleImage = 'assets/storybook/images/example.jpg';

const missingImage = 'assets/storybook/images/missing.jpg';

/**
 * Storybook host for demonstrating image loading,
 * responsive layouts and localized alternative text.
 */
@Component({
	selector: 'theme-image-loader-story-host',
	imports: [ImageLoaderComponent],
	template: `
		<div [style.max-width]="maxWidth()" class="fpa-width-100">
			@if (outsideViewport()) {
				<div style="min-height: 150vh;">
					<p class="fpa-paragraph">
						{{ scrollInstruction() }}
					</p>
				</div>
			}

			@if (replacementSrc(); as replacement) {
				<button type="button" class="fpa-mb-1" (click)="currentSrc.set(currentSrc() === replacement ? src() : replacement)">
					{{ replaceLabel() }}
				</button>
			}

			<theme-image-loader [src]="currentSrc()" [alt]="text(alt())" />
		</div>
	`
})
class ImageLoaderStoryHostComponent {
	public readonly src = input(exampleImage);

	public readonly alt = input('Example demonstration image');

	public readonly maxWidth = input('48rem');

	public readonly outsideViewport = input(false);

	public readonly replacementSrc = input('');

	/** @ignore */
	protected readonly currentSrc = linkedSignal(() => this.src());

	/** @ignore */
	protected readonly replaceLabel = translateSignal('storybook.imageLoader.replaceSource');

	/** @ignore */
	protected readonly text = storyText('imageLoader');

	/** @ignore */
	protected readonly scrollInstruction = translateSignal('storybook.imageLoader.scrollInstruction');
}

const meta: Meta<ImageLoaderStoryHostComponent> = {
	title: 'Shared UI/Display/Image Loader',
	component: ImageLoaderStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
Displays images with lazy loading, responsive image
sources and placeholder handling.

## Import

\`\`\`typescript
import {
	ImageLoaderComponent
} from '@application-platform/shared-ui-theme';
\`\`\`

Add ImageLoaderComponent to the imports of your
Angular component.

## Lazy loading

The component uses IntersectionObserver with a
50px root margin.

The image element is created only when a non-empty
source enters the loading range. Both src and srcset
are deferred until then.

## Loading states

| State | Behavior |
| --- | --- |
| Idle | Neutral placeholder without an image request |
| Loading | Spinner and localized loading message for informative images |
| Loaded | Responsive image |
| Error | Error placeholder with localized feedback for informative images |

An empty source returns the component to its idle state.

After a loading error, leaving and re-entering the
viewport does not retry the failed image.

Changing the source starts a new loading lifecycle
once the component is within the loading range.

## Configured image sizes

| Viewport | Image size |
| --- | --- |
| Up to 600px | 480px |
| Up to 900px | 768px |
| Above 900px | 1200px |

## Accessibility

- Provide meaningful alternative text for informative images.
- Use an empty alt attribute for decorative images.
- Translate alternative text when appropriate.
- Avoid repeating information already provided by surrounding text.

## Guidelines

- Provide all required responsive image variants.
- Prefer optimized image formats and file sizes.
- Use the component for images that benefit from lazy loading.
- Use application-local image assets with predictable file names.

## Source URLs

Relative source paths are resolved against the
document base URL.

Absolute HTTP and HTTPS URLs preserve their origin,
query parameters and URL fragments when responsive
variants are generated.

Sources without a file extension and data URLs use
only the original source.

Responsive image widths and sizes are currently fixed.

## Storybook controls

Only src and alt are ImageLoaderComponent inputs.

The maxWidth, outsideViewport and replacementSrc
properties belong to the demonstration host.
			`
			},
			source: {
				language: 'html',
				code: `<theme-image-loader
	src="/assets/images/example.jpg"
	alt="Description of the image"
/>`
			}
		}
	},
	args: {
		src: exampleImage,
		alt: 'Example demonstration image',
		maxWidth: '48rem',
		outsideViewport: false
	},
	argTypes: {
		src: {
			control: 'text',
			description: 'Source URL of the image. Responsive image variants ' + 'are derived automatically from the file name.',
			table: {
				type: {
					summary: 'string'
				},
				category: 'Inputs'
			}
		},
		alt: {
			control: 'text',
			description: 'Alternative text describing the image. ' + 'Use an empty string for decorative images.',
			table: {
				type: {
					summary: 'string'
				},
				category: 'Inputs'
			}
		},
		maxWidth: {
			control: 'text',
			description: 'Maximum width of the surrounding example container.',
			table: {
				category: 'Storybook Host'
			}
		},
		outsideViewport: {
			control: 'boolean',
			description: 'Places the image below the initial viewport ' + 'to demonstrate lazy loading.',
			table: {
				category: 'Storybook Host'
			}
		},
		replacementSrc: {
			table: {
				disable: true
			}
		}
	}
};

export default meta;

type Story = StoryObj<ImageLoaderStoryHostComponent>;

export const Playground: Story = {
	play: async ({ canvas, step, globals }) => {
		const local = expectedText(globals);

		const image = await canvas.findByRole<HTMLImageElement>('img', {
			name: local('Example demonstration image', 'Beispielbild zur Demonstration')
		});

		await step('Wait for the image to load', async () => {
			await waitFor(async () => {
				await expect(image.complete).toBe(true);
				await expect(image.naturalWidth).toBeGreaterThan(0);
				await expect(image.currentSrc).not.toContain('data:');
				await expect(image).toHaveClass('loaded');
			});
		});
	}
};

export const ResponsiveImage: Story = {
	args: {
		alt: 'Responsive demonstration image',
		src: `${exampleImage}?variant=responsive`
	},
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates responsive image sources. ' +
					'The browser selects an appropriate image variant ' +
					'based on viewport size and device pixel ratio.'
			}
		}
	},
	play: async ({ canvas, step, globals }) => {
		const local = expectedText(globals);

		const image = await canvas.findByRole<HTMLImageElement>('img', {
			name: local('Responsive demonstration image', 'Responsives Beispielbild')
		});

		await step('Verify the responsive image source', async () => {
			await waitFor(async () => {
				await expect(image.complete).toBe(true);
				await expect(image.naturalWidth).toBeGreaterThan(0);

				const selected = new URL(image.currentSrc);

				await expect(selected.pathname).toMatch(/\/example-(480|768|1200)w\.jpg$/);
				await expect(selected.searchParams.get('variant')).toBe('responsive');
			});
		});
	}
};

export const LazyLoading: Story = {
	args: {
		alt: 'Lazily loaded demonstration image',
		outsideViewport: true
	},
	parameters: {
		docs: {
			description: {
				story:
					'Places the image outside the initial viewport. ' +
					'Scroll down to trigger lazy loading through ' +
					'IntersectionObserver.'
			}
		}
	},
	play: async ({ canvas, canvasElement, globals, step }) => {
		const local = expectedText(globals);
		const loader = canvasElement.querySelector('theme-image-loader');

		if (!loader) {
			throw new Error('Image loader not found.');
		}

		await step('Verify that no source is attached outside the loading range', async () => {
			await expect(loader.getBoundingClientRect().top).toBeGreaterThan(window.innerHeight + 50);
			await expect(loader.querySelector('img')).toBeNull();
		});

		await step('Scroll into view and wait for the real image', async () => {
			loader.scrollIntoView({
				block: 'center',
				behavior: 'instant'
			});

			const image = await canvas.findByRole<HTMLImageElement>('img', {
				name: local('Lazily loaded demonstration image', 'Verzögert geladenes Beispielbild')
			});

			await expect(image.naturalWidth).toBeGreaterThan(0);
		});
	}
};

export const MissingImage: Story = {
	args: {
		src: missingImage,
		alt: 'Unavailable demonstration image'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates placeholder handling when the ' + 'requested image cannot be loaded.'
			}
		}
	},
	play: async ({ canvas, canvasElement, globals }) => {
		const local = expectedText(globals);
		const status = canvas.getByRole('status');

		await waitFor(async () => {
			await expect(status).toHaveTextContent(local('The image could not be loaded.', 'Das Bild konnte nicht geladen werden.'));
		});

		await expect(status).toHaveTextContent(local('Unavailable demonstration image', 'Nicht verfügbares Beispielbild'));

		await expect(status).toBeVisible();
		await expect(status.scrollHeight).toBeLessThanOrEqual(status.clientHeight);
		await expect(canvasElement.querySelector('theme-image-loader > img')).toBeNull();
		await expect(canvasElement.querySelector('.fpa-spinner')).toBeNull();
	}
};

export const EmptySource: Story = {
	args: {
		src: '',
		alt: 'Image without a source'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates the behavior when no image ' + 'source is provided.'
			}
		}
	},
	play: async ({ canvas, canvasElement }) => {
		const status = canvas.getByRole('status');

		await expect(status.textContent.trim()).toBe('');
		await expect(status.getBoundingClientRect().height).toBeGreaterThan(0);
		await expect(canvasElement.querySelector('img, .fpa-spinner')).toBeNull();
	}
};

export const SourceChange: Story = {
	args: {
		src: missingImage,
		replacementSrc: exampleImage
	},
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates recovery after an image loading error. ' +
					'Use the button to switch between an unavailable ' +
					'and a valid image source.'
			}
		}
	},
	play: async ({ canvas, canvasElement, globals, userEvent }) => {
		const local = expectedText(globals);
		const status = canvas.getByRole('status');

		await canvas.findByText(local('The image could not be loaded.', 'Das Bild konnte nicht geladen werden.'));

		await userEvent.click(
			canvas.getByRole('button', {
				name: local('Change source', 'Quelle wechseln')
			})
		);

		const image = await canvas.findByRole<HTMLImageElement>('img', {
			name: local('Example demonstration image', 'Beispielbild zur Demonstration')
		});

		await expect(image.naturalWidth).toBeGreaterThan(0);
		await expect(canvas.getByRole('status')).toBe(status);
		await expect(status.textContent.trim()).toBe('');
		await expect(canvasElement.querySelector('.fpa-spinner')).toBeNull();
	}
};

export const DecorativeImage: Story = {
	args: {
		alt: ''
	},
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates a decorative image with an empty ' +
					'alt attribute. Decorative images do not require ' +
					'an accessible name.'
			},
			source: {
				language: 'html',
				code: `<theme-image-loader
	src="/assets/images/example.jpg"
	alt=""
/>`
			}
		}
	},
	play: async ({ canvas, canvasElement }) => {
		await waitFor(async () => {
			const image = canvasElement.querySelector('img');

			await expect(image?.naturalWidth).toBeGreaterThan(0);
			await expect(image).not.toHaveAttribute('aria-hidden');
			await expect(image).toHaveAttribute('alt', '');
		});

		await expect(canvas.queryByRole('img')).toBeNull();
		await expect(canvas.queryByRole('status')).toBeNull();
	}
};

export const NarrowLayout: Story = {
	args: {
		maxWidth: '16rem'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates image scaling inside a narrow ' + 'container while preserving the aspect ratio.'
			}
		}
	},
	play: async ({ canvas }) => {
		const image = await canvas.findByRole<HTMLImageElement>('img');
		const loader = image.closest('theme-image-loader');

		await expect(image.clientWidth).toBeGreaterThan(0);
		await expect(image.clientWidth).toBe(loader?.clientWidth);
		await expect(loader?.scrollWidth).toBe(loader?.clientWidth);
	}
};
