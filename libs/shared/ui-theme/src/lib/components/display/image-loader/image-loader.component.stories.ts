/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';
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
		<div [style.max-width]="maxWidth()" style="width: 100%;">
			@if (outsideViewport()) {
				<div style="min-height: 150vh;">
					<p class="fpa-paragraph">
						{{ scrollInstruction() }}
					</p>
				</div>
			}

			<theme-image-loader [src]="src()" [alt]="text(alt())" />
		</div>
	`
})
class ImageLoaderStoryHostComponent {
	public readonly src = input(exampleImage);

	public readonly alt = input('Example demonstration image');

	public readonly maxWidth = input('48rem');

	public readonly outsideViewport = input(false);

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

The component uses IntersectionObserver to load
the image when it approaches the viewport.

A placeholder is displayed before the image is
loaded and when loading fails.

## Responsive image sources

Responsive image URLs are derived automatically
from the original image path.

For the following source:

\`\`\`text
/assets/images/example.jpg
\`\`\`

Provide the corresponding image files:

| File | Width |
| --- | --- |
| example.jpg | Original |
| example-480w.jpg | 480px |
| example-768w.jpg | 768px |
| example-1200w.jpg | 1200px |

The browser selects an appropriate image source
based on the configured sizes and device pixel ratio.

The component does not generate or resize image files.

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

## Current limitations

Responsive image widths and sizes are currently fixed.

Responsive variant URLs are derived from the source
pathname and do not preserve an external origin,
query parameters or URL fragments.

The component does not currently observe source changes
to restart the image loading lifecycle.

## Storybook controls

The maxWidth and outsideViewport controls belong
to the demonstration host and are not inputs of
ImageLoaderComponent.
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
		alt: 'Responsive demonstration image'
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

				await expect(image.currentSrc).toMatch(/example-(480|768|1200)w\.jpg$/);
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
	}
};
