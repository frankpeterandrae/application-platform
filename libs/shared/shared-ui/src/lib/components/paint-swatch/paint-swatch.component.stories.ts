/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { PaintColorGroup, type Paint } from '@application-platform/paint';
import { TranslocoPipe } from '@jsverse/transloco';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';

import { PaintSwatchComponent } from './paint-swatch.component';

const defaultPaint: Paint = {
	id: 'storybook:default',
	brand: 'storybook',
	sku: 'default',
	name: 'Standard Paint',
	mainColor: '#d95145',
	secondaryColor: '#8b2424',
	colorGroups: []
};

const metallicPaint: Paint = {
	id: 'storybook:metallic',
	brand: 'storybook',
	sku: 'metallic',
	name: 'Metallic Paint',
	mainColor: '#66717e',
	secondaryColor: '#e0e5ed',
	colorGroups: [PaintColorGroup.Metallic]
};

const inkPaint: Paint = {
	id: 'storybook:ink',
	brand: 'storybook',
	sku: 'ink',
	name: 'Ink',
	mainColor: '#172f8a',
	secondaryColor: '#6a98df',
	colorGroups: [PaintColorGroup.Inks]
};

const glazePaint: Paint = {
	id: 'storybook:glaze',
	brand: 'storybook',
	sku: 'glaze',
	name: 'Glaze',
	mainColor: '#793696',
	secondaryColor: '#d99ce8',
	colorGroups: [PaintColorGroup.Glaze]
};

const washPaint: Paint = {
	id: 'storybook:wash',
	brand: 'storybook',
	sku: 'wash',
	name: 'Wash',
	mainColor: '#33271b',
	secondaryColor: '#b99a72',
	colorGroups: [PaintColorGroup.Washes]
};

const technicalPaint: Paint = {
	id: 'storybook:technical',
	brand: 'storybook',
	sku: 'technical',
	name: 'Technical Paint',
	mainColor: '#594332',
	secondaryColor: '#bfa27b',
	colorGroups: [PaintColorGroup.Technical]
};

const singleColorPaint: Paint = {
	id: 'storybook:single-color',
	brand: 'storybook',
	sku: 'single-color',
	name: 'Single Color Paint',
	mainColor: '#287e76',
	colorGroups: []
};

const paintExamples = [
	{
		label: 'storybook.paintSwatch.defaultPaint',
		paint: defaultPaint
	},
	{
		label: 'storybook.paintSwatch.metallic',
		paint: metallicPaint
	},
	{
		label: 'storybook.paintSwatch.ink',
		paint: inkPaint
	},
	{
		label: 'storybook.paintSwatch.glaze',
		paint: glazePaint
	},
	{
		label: 'storybook.paintSwatch.wash',
		paint: washPaint
	},
	{
		label: 'storybook.paintSwatch.technical',
		paint: technicalPaint
	},
	{
		label: 'storybook.paintSwatch.withoutSecondaryColor',
		paint: singleColorPaint
	}
];

const sizeExamples = [
	{
		label: 'storybook.paintSwatch.small',
		size: '2rem'
	},
	{
		label: 'storybook.paintSwatch.medium',
		size: '4rem'
	},
	{
		label: 'storybook.paintSwatch.large',
		size: '8rem'
	}
];

const meta: Meta<PaintSwatchComponent> = {
	title: 'Shared UI/Display/Paint Swatch',
	component: PaintSwatchComponent,
	tags: ['autodocs'],
	decorators: [
		moduleMetadata({
			imports: [TranslocoPipe]
		})
	],
	parameters: {
		layout: 'centered',
		docs: {
			description: {
				component:
					'Renders a paint swatch as a scalable SVG paint blob. ' +
					'The appearance is determined by the main color, ' +
					'optional secondary color and paint color groups. ' +
					'Supported variants include standard paints, metallics, ' +
					'inks, glazes, washes and technical paints. ' +
					'A single color can be provided without a Paint object. ' +
					'Paint colors take precedence over the color input. ' +
					'The swatch fills its parent container and preserves ' +
					'its aspect ratio. ' +
					'The SVG is decorative and should be accompanied by ' +
					'accessible text when used to communicate information.'
			},
			source: {
				code: `<fpa-shared-ui-paint-swatch
	[paint]="paint"
/>

<fpa-shared-ui-paint-swatch
	[color]="color"
/>`
			}
		}
	},
	args: {
		color: '#287e76',
		paint: undefined
	},
	argTypes: {
		color: {
			control: 'color',
			description: 'Fallback color used when no paint color is provided.',
			table: {
				type: {
					summary: 'string | undefined'
				},
				defaultValue: {
					summary: 'undefined'
				},
				category: 'Inputs'
			}
		},
		paint: {
			control: 'object',
			description: 'Paint definition containing the main color, optional ' + 'secondary color and color groups.',
			table: {
				type: {
					summary: 'Paint | undefined'
				},
				defaultValue: {
					summary: 'undefined'
				},
				category: 'Inputs'
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<div style="width: 8rem; height: 8rem;">
				<fpa-shared-ui-paint-swatch
					[paint]="paint"
					[color]="color"
				/>
			</div>
		`
	})
};

export default meta;

type Story = StoryObj<PaintSwatchComponent>;

export const Playground: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates a single color without a Paint object. ' + 'Use the color picker to change the displayed color.'
			}
		}
	}
};

export const DefaultPaint: Story = {
	args: {
		paint: defaultPaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays a standard paint using a horizontal gradient ' + 'between its secondary and main color.'
			}
		}
	}
};

export const Metallic: Story = {
	args: {
		paint: metallicPaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Uses a radial gradient to represent a metallic finish.'
			}
		}
	}
};

export const Ink: Story = {
	args: {
		paint: inkPaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Uses a vertical gradient to represent an ink.'
			}
		}
	}
};

export const Glaze: Story = {
	args: {
		paint: glazePaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates the vertical gradient used for glazes.'
			}
		}
	}
};

export const Wash: Story = {
	args: {
		paint: washPaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Uses a radial gradient with the main color in the ' + 'center and the secondary color towards the edges.'
			}
		}
	}
};

export const Technical: Story = {
	args: {
		paint: technicalPaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays a split paint blob with a lighter upper ' + 'section derived from the secondary color.'
			}
		}
	}
};

export const WithoutSecondaryColor: Story = {
	args: {
		paint: singleColorPaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Falls back to the main color when no secondary ' + 'color is provided.'
			}
		}
	}
};

export const MultipleSwatches: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Displays all paint variants simultaneously. ' +
					'Each swatch uses independent SVG resource identifiers, ' +
					'allowing multiple instances to coexist without ' +
					'gradient or clipping conflicts.'
			}
		}
	},
	argTypes: {
		color: {
			control: false
		},
		paint: {
			control: false
		}
	},
	render: () => ({
		props: {
			paintExamples
		},
		template: `
			<div
				style="
					display: grid;
					grid-template-columns:
						repeat(auto-fit, minmax(8rem, 1fr));
					gap: 1rem;
					width: 100%;
					max-width: 40rem;
				"
			>
				@for (example of paintExamples; track example.paint.id) {
					<figure
						style="
							display: flex;
							flex-direction: column;
							align-items: center;
							margin: 0;
						"
					>
						<div style="width: 6rem; height: 6rem;">
							<fpa-shared-ui-paint-swatch
								[paint]="example.paint"
							/>
						</div>

						<figcaption style="text-align: center;">
							{{ example.label | transloco }}
						</figcaption>
					</figure>
				}
			</div>
		`
	})
};

export const DifferentSizes: Story = {
	args: {
		paint: metallicPaint
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates how the SVG scales to different ' + 'container sizes while preserving its aspect ratio.'
			}
		}
	},
	render: (args) => ({
		props: {
			...args,
			sizeExamples
		},
		template: `
			<div
				style="
					display: flex;
					flex-wrap: wrap;
					align-items: flex-end;
					justify-content: center;
					gap: 2rem;
				"
			>
				@for (example of sizeExamples; track example.size) {
					<figure
						style="
							display: flex;
							flex-direction: column;
							align-items: center;
							margin: 0;
						"
					>
						<div
							[style.width]="example.size"
							[style.height]="example.size"
						>
							<fpa-shared-ui-paint-swatch
								[paint]="paint"
								[color]="color"
							/>
						</div>

						<figcaption>
							{{ example.label | transloco }}
						</figcaption>
					</figure>
				}
			</div>
		`
	})
};
