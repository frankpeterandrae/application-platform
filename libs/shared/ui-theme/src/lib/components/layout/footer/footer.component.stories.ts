/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TranslocoPipe } from '@jsverse/transloco';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';

import { StatusIndicatorComponent } from '../../display/status-indicator/status-indicator.component';

import { FooterComponent } from './footer.component';

const meta: Meta<FooterComponent> = {
	title: 'Shared UI/Layout/Footer',
	component: FooterComponent,
	tags: ['autodocs'],
	decorators: [
		moduleMetadata({
			imports: [TranslocoPipe, StatusIndicatorComponent]
		})
	],
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { FooterComponent, StatusIndicatorComponent } from '@application-platform/shared-ui-theme';
\`\`\`

Displays the copyright notice and optional translated build version label.

## Usage

\`\`\`html
<theme-footer buildVersion="1.2.3" />
\`\`\`

Omit buildVersion to hide the version. Project additional content such as legal links or connection indicators.

\`\`\`html
<theme-footer [buildVersion]="version">
  <theme-status-indicator [active]="connected()"
    [label]="connectionLabel()" />
</theme-footer>
\`\`\`

Import StatusIndicatorComponent as well when projecting it. Supply the version from application build metadata and derive connection state and translated labels from the application service. The footer wraps its content when space is limited.

## Accessibility

Use meaningful link and status labels. Keep the footer in the application shell.
				`
			}
		}
	},
	args: {
		buildVersion: '1.2.3'
	},
	argTypes: {
		buildVersion: {
			control: 'text',
			description: 'Optional application build version. ' + 'The version label is translated using the active application language.',
			table: {
				type: {
					summary: 'string | undefined'
				},
				defaultValue: {
					summary: 'undefined'
				}
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<theme-footer [buildVersion]="buildVersion" />
		`
	})
};

export default meta;

type Story = StoryObj<FooterComponent>;

export const Playground: Story = {};

export const WithoutVersion: Story = {
	args: {
		buildVersion: undefined
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays only the copyright notice without a build version.'
			}
		}
	}
};

export const WithLinks: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates projected legal and privacy links, ' + 'as commonly used in public-facing applications.'
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<theme-footer [buildVersion]="buildVersion">
				<a
					class="fpa-link"
					href="#legal-notice"
				>
					{{ 'storybook.footer.legalNotice' | transloco }}
				</a>

				<a
					class="fpa-link"
					href="#privacy-policy"
				>
					{{ 'storybook.footer.privacyPolicy' | transloco }}
				</a>
			</theme-footer>

			<div class="fpa-p-1">
				<section id="legal-notice">
					<h2 class="h5">
						{{ 'storybook.footer.legalNotice' | transloco }}
					</h2>
				</section>

				<section id="privacy-policy" class="fpa-mt-1">
					<h2 class="h5">
						{{ 'storybook.footer.privacyPolicy' | transloco }}
					</h2>
				</section>
			</div>
		`
	})
};

export const WithConnectionStatus: Story = {
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates the integration of connection status ' +
					'indicators into the footer. The footer itself does ' +
					'not manage or monitor connections.'
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<theme-footer [buildVersion]="buildVersion">
				<theme-status-indicator
					[active]="true"
					[label]="'storybook.status.connected' | transloco"
				/>

				<theme-status-indicator
					[active]="false"
					[label]="'storybook.status.disconnected' | transloco"
				/>
			</theme-footer>
		`
	})
};

export const LongBuildVersion: Story = {
	args: {
		buildVersion: '1.2.3-feature-78-storybook-part-3+97c88222a9104993798c2d5c78ca753164c63591'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates the handling of long build identifiers ' + 'containing branch names and commit hashes.'
			}
		}
	}
};

export const NarrowLayout: Story = {
	args: {
		buildVersion: '1.2.3'
	},
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates automatic wrapping of projected content, ' +
					'copyright information and build version in a narrow container.'
			}
		}
	},
	render: (args) => ({
		props: args,
		template: `
			<div style="width: 100%; max-width: 20rem;">
				<theme-footer [buildVersion]="buildVersion">
					<theme-status-indicator
						[active]="true"
						[label]="'storybook.status.connected' | transloco"
					/>

					<theme-status-indicator
						[active]="false"
						[label]="'storybook.status.disconnected' | transloco"
					/>
				</theme-footer>
			</div>
		`
	})
};
