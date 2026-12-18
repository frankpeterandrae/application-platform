/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, input, signal } from '@angular/core';
import { translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';

import { IconDefinition } from '../../enums';
import { expectedText } from '../../story-text';

interface IconEntry {
	name: string;
	resource: IconDefinition;
}

const ICONS: IconEntry[] = Object.entries(IconDefinition)
	.filter(([, resource]) => resource !== IconDefinition.NONE)
	.map(([name, resource]) => ({
		name,
		resource
	}))
	.sort((a, b) => a.name.localeCompare(b.name));

@Component({
	selector: 'theme-icon-catalog-story',
	imports: [FastSvgComponent],
	template: `
		<div class="icon-search">
			<label>
				<span>{{ searchLabel() }}</span>

				<input type="search" [value]="search()" (input)="updateSearch($event)" />
			</label>

			<p role="status">
				{{ filteredIcons().length }} / {{ icons.length }}
				{{ iconsLabel() }}
			</p>
		</div>

		<div class="icon-grid">
			@for (icon of filteredIcons(); track icon.name) {
				<button type="button" class="icon-entry" (click)="copyIcon(icon)">
					<fast-svg class="fpa-accent-text" [name]="icon.resource" [size]="size()" aria-hidden="true" />

					<code
						><span class="copy-action">{{ copyLabel() }}: </span>{{ icon.name }}</code
					>

					<small>{{ icon.resource }}</small>
				</button>
			} @empty {
				<p>{{ emptyLabel() }}</p>
			}
		</div>

		<p role="status">
			{{ copyMessage() }}
		</p>
	`,
	styles: `
		:host {
			display: block;
			padding: 1rem;
			color: var(--fpa-text);
			background: var(--fpa-surface);
		}

		.icon-search label {
			display: flex;
			flex-direction: column;
			gap: 0.5rem;
		}

		.icon-search input {
			box-sizing: border-box;
			width: 100%;
			padding: 0.75rem;
			border: 1px solid var(--fpa-border);
			border-radius: 0.5rem;
			color: var(--fpa-text);
			background: var(--fpa-surface);
			font: inherit;
		}

		.icon-grid {
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
			gap: 0.75rem;
		}

		.icon-entry {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 0.75rem;
			min-width: 0;
			min-height: 8rem;
			padding: 1rem;
			border: 1px solid var(--fpa-border);
			border-radius: 0.5rem;
			background: var(--fpa-surface);
			color: var(--fpa-text);
			font: inherit;
			cursor: pointer;
		}

		.copy-action {
			position: absolute;
			clip-path: inset(50%);
			white-space: nowrap;
		}

		.icon-entry:hover {
			background: var(--fpa-hover);
		}

		.icon-entry:active {
			background: var(--fpa-active);
		}

		.icon-entry:focus-visible,
		.icon-search input:focus-visible {
			outline: 2px solid var(--fpa-focus);
			outline-offset: 2px;
		}

		.icon-entry code,
		.icon-entry small {
			overflow-wrap: anywhere;
			max-width: 100%;
		}
	`
})
class IconCatalogStoryComponent {
	public readonly size = input('32');

	protected readonly icons = ICONS;
	protected readonly search = signal('');

	protected readonly searchLabel = translateSignal('storybook.icons.search');

	protected readonly iconsLabel = translateSignal('storybook.icons.icons');

	protected readonly copyLabel = translateSignal('storybook.icons.copy');

	protected readonly emptyLabel = translateSignal('storybook.icons.empty');

	private readonly copiedLabel = translateSignal('storybook.icons.copied');

	private readonly copyFailedLabel = translateSignal('storybook.icons.copyFailed');

	private readonly copiedIcon = signal<string | undefined>(undefined);

	private readonly copyFailed = signal(false);

	protected readonly copyMessage = computed(() => {
		if (this.copyFailed()) {
			return this.copyFailedLabel();
		}

		const icon = this.copiedIcon();

		return icon ? `${this.copiedLabel()}: ${icon}` : '';
	});

	protected readonly filteredIcons = computed(() => {
		const search = this.search().trim().toLowerCase();

		return this.icons.filter(({ name, resource }) => name.toLowerCase().includes(search) || resource.toLowerCase().includes(search));
	});

	protected updateSearch(event: Event): void {
		const input = event.target as HTMLInputElement;

		this.search.set(input.value);
	}

	protected async copyIcon(icon: IconEntry): Promise<void> {
		const value = `IconDefinition.${icon.name}`;

		this.copiedIcon.set(undefined);
		this.copyFailed.set(false);

		try {
			await navigator.clipboard.writeText(value);

			this.copiedIcon.set(value);
		} catch {
			this.copyFailed.set(true);
		}
	}
}

const meta: Meta<IconCatalogStoryComponent> = {
	title: 'Foundations/Icons',
	component: IconCatalogStoryComponent,
	tags: ['!autodocs'],
	parameters: {
		layout: 'padded'
	},
	args: {
		size: '32'
	},
	argTypes: {
		size: {
			control: 'select',
			options: ['16', '24', '32', '48', '64'],
			description: 'Rendered icon size in pixels.'
		}
	}
};

export default meta;

type Story = StoryObj<IconCatalogStoryComponent>;

export const Catalog: Story = {};

export const SmallIcons: Story = {
	args: {
		size: '16'
	}
};

export const LargeIcons: Story = {
	args: {
		size: '64'
	}
};

export const Search: Story = {
	play: async ({ canvas, userEvent, globals, step }) => {
		const local = expectedText(globals);

		const search = canvas.getByRole('searchbox', {
			name: local('Search icons', 'Icons suchen')
		});

		await step('Filter icons by enum name', async () => {
			await userEvent.type(search, 'NFC');

			await expect(canvas.getAllByRole('button')).toHaveLength(1);

			await expect(
				canvas.getByRole('button', {
					name: `${local('Copy icon', 'Icon kopieren')}: NFC ${IconDefinition.NFC}`
				})
			).toBeVisible();
		});

		await step('Filter icons by resource path', async () => {
			await userEvent.clear(search);
			await userEvent.type(search, 'paintbrush');

			await expect(canvas.getAllByRole('button')).toHaveLength(1);

			await expect(
				canvas.getByRole('button', {
					name: `${local('Copy icon', 'Icon kopieren')}: BRUSH ${IconDefinition.BRUSH}`
				})
			).toBeVisible();
		});

		await step('Display the empty search state', async () => {
			await userEvent.clear(search);
			await userEvent.type(search, 'non-existing-icon');

			await expect(canvas.queryAllByRole('button')).toHaveLength(0);

			await expect(canvas.getByText(local('No matching icons.', 'Keine passenden Icons gefunden.'))).toBeVisible();
		});

		await step('Restore the complete catalog', async () => {
			await userEvent.clear(search);

			await expect(canvas.getAllByRole('button')).toHaveLength(ICONS.length);
		});
	}
};
