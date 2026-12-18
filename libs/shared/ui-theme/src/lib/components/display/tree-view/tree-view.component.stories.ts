/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { JsonPipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, within } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { TreeViewComponent, type FolderItem, type LeafItem, type TreeItems } from './tree-view.component';

/** Creates a leaf node containing example application data. */
function leaf(id: string, label: string, content: unknown = id): LeafItem<unknown> {
	return {
		id,
		label,
		type: 'leaf',
		content
	};
}

/** Creates a folder containing nested tree items. */
function folder(id: string, label: string, children: TreeItems[] = [], expanded = false): FolderItem {
	return {
		id,
		label,
		type: 'folder',
		expanded,
		children
	};
}

const DEFAULT_ITEMS: TreeItems[] = [
	folder('project', 'Project', [
		folder('source', 'Source', [
			leaf('application', 'Application', {
				name: 'application',
				version: 1
			}),
			leaf('configuration', 'Configuration', {
				enabled: true
			})
		]),
		folder('assets', 'Assets', [leaf('images', 'Images'), leaf('icons', 'Icons')]),
		leaf('documentation', 'Documentation')
	]),
	leaf('license', 'License')
];

const EXPANDED_ITEMS: TreeItems[] = [
	folder(
		'project',
		'Project',
		[
			folder('source', 'Source', [leaf('application', 'Application'), leaf('configuration', 'Configuration')], true),
			folder('assets', 'Assets', [leaf('images', 'Images'), leaf('icons', 'Icons')]),
			leaf('documentation', 'Documentation')
		],
		true
	),
	leaf('license', 'License')
];

const NESTED_ITEMS: TreeItems[] = [
	folder('project', 'Project', [
		folder('source', 'Source', [
			folder('components', 'Components', [folder('shared', 'Shared', [leaf('button', 'Button'), leaf('input', 'Input')])])
		])
	])
];

const LEAF_ITEMS: TreeItems[] = [
	leaf('application', 'Application', 42),
	leaf('configuration', 'Configuration', {
		enabled: true
	}),
	leaf('documentation', 'Documentation', 'documentation')
];

const LONG_LABEL_ITEMS: TreeItems[] = [
	folder(
		'long-folder',
		'Folder with a particularly long descriptive name',
		[
			leaf('long-leaf', 'An item with a long label that may exceed the available width'),
			folder(
				'long-nested-folder',
				'Nested folder with another long descriptive name',
				[leaf('nested-leaf', 'Deeply nested item with additional descriptive information')],
				true
			)
		],
		true
	)
];

/**
 * Storybook host demonstrating hierarchical data
 * and the selectedItem output.
 */
@Component({
	selector: 'theme-tree-view-story-host',
	imports: [TreeViewComponent, JsonPipe],
	template: `
		<div class="tree-container" [style.width]="width()" [style.max-height]="maxHeight()">
			<theme-tree-view [items]="translatedItems()" (selectedItem)="onItemSelected($event)" />
		</div>

		@if (showSelection()) {
			<div class="selection-result fpa-mt-1">
				<p role="status">
					<strong>{{ text('Selected item') }}:</strong>

					@if (selection(); as item) {
						{{ item.label }}
					} @else {
						{{ text('No item selected') }}
					}
				</p>

				@if (selection(); as item) {
					<pre>{{ item.content | json }}</pre>
				}
			</div>
		}
	`,
	styles: `
		:host {
			display: block;
		}

		.tree-container {
			max-width: 100%;
			overflow: auto;
		}

		.selection-result pre {
			white-space: pre-wrap;
			overflow-wrap: anywhere;
		}
	`
})
class TreeViewStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('treeView');

	/** Hierarchical collection of folders and leaf items. */
	public readonly items = input<TreeItems[]>(DEFAULT_ITEMS);

	/** Width of the surrounding story container. */
	public readonly width = input('24rem');

	/** Maximum height of the surrounding story container. */
	public readonly maxHeight = input('none');

	/** Displays the selected item and its application data. */
	public readonly showSelection = input(true);

	/** Callback demonstrating the selectedItem output. */
	public readonly selectedItem = input<(item: LeafItem<unknown>) => void>();

	protected readonly selectedId = signal<string | undefined>(undefined);

	protected readonly translatedItems = computed(() => this.translateItems(this.items()));

	protected readonly selection = computed(() => this.findLeaf(this.translatedItems(), this.selectedId()));

	protected onItemSelected(item: LeafItem<unknown>): void {
		this.selectedId.set(item.id);
		this.selectedItem()?.(item);
	}

	/**
	 * Creates independent tree nodes and translates their labels.
	 * The TreeView currently mutates the expanded property.
	 */
	private translateItems(items: TreeItems[]): TreeItems[] {
		return items.map((item) => {
			if (item.type === 'folder') {
				return {
					...item,
					label: this.translateLabel(item.label),
					children: this.translateItems(item.children)
				};
			}

			return {
				...item,
				label: this.translateLabel(item.label)
			};
		});
	}

	/** Resolves the selected leaf using its stable identifier. */
	private findLeaf(items: TreeItems[], id: string | undefined): LeafItem<unknown> | undefined {
		if (id === undefined) {
			return undefined;
		}

		for (const item of items) {
			if (item.type === 'leaf') {
				if (item.id === id) {
					return item;
				}

				continue;
			}

			const result = this.findLeaf(item.children, id);

			if (result) {
				return result;
			}
		}

		return undefined;
	}

	private translateLabel(label: string): string {
		const numberedItem = /^Item (\d+)$/.exec(label);

		if (numberedItem) {
			return `${this.text('Item')} ${numberedItem[1]}`;
		}

		return this.text(label);
	}
}

const meta: Meta<TreeViewStoryHostComponent> = {
	title: 'Shared UI/Display/TreeView',
	component: TreeViewStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
Displays hierarchical data using expandable folders
and selectable leaf items.

Selecting a leaf emits the complete item,
including its application data.

## Import

\`\`\`typescript
import {
	TreeViewComponent,
	type TreeItems,
	type FolderItem,
	type LeafItem
} from '@application-platform/shared/ui-theme';
\`\`\`

Add TreeViewComponent to the imports of your
Angular component.

## Tree configuration

Define the hierarchical data structure in your component.

\`\`\`typescript
protected readonly items: TreeItems[] = [
	{
		id: 'project',
		label: 'Project',
		type: 'folder',
		expanded: true,
		children: [
			{
				id: 'application',
				label: 'Application',
				type: 'leaf',
				content: {
					name: 'application',
					version: 1
				}
			},
			{
				id: 'configuration',
				label: 'Configuration',
				type: 'leaf',
				content: {
					enabled: true
				}
			}
		]
	},
	{
		id: 'documentation',
		label: 'Documentation',
		type: 'leaf',
		content: 'documentation'
	}
];
\`\`\`

## Node types

The tree supports two different node types.

### Folder

A folder contains child nodes and an expansion state.

\`\`\`typescript
type FolderItem = {
	id: string;
	label: string;
	type: 'folder';
	expanded: boolean;
	children: TreeItems[];
};
\`\`\`

Folders can contain additional folders and leaf items.

### Leaf

A leaf represents a selectable application item.

\`\`\`typescript
type LeafItem<T> = {
	id: string;
	label: string;
	type: 'leaf';
	content: T;
};
\`\`\`

The content property can contain primitive values
or structured application data.

## Selection

The selectedItem output emits the complete selected leaf.

\`\`\`typescript
import { signal } from '@angular/core';

protected readonly selected =
	signal<LeafItem<unknown> | undefined>(undefined);

protected onItemSelected(item: LeafItem<unknown>): void {
	this.selected.set(item);
}
\`\`\`

The consuming component is responsible for handling
the selected item and its application data.

The output does not emit folder expansion events.

## Reactive data

The tree can also receive data from a signal.

\`\`\`typescript
protected readonly items = signal<TreeItems[]>([]);
\`\`\`

\`\`\`html
<theme-tree-view
	[items]="items()"
	(selectedItem)="onItemSelected($event)"
/>
\`\`\`

## Expansion state

The expanded property defines whether a folder
is initially expanded.

The current implementation directly modifies this
property when a folder is toggled.

Do not pass frozen or immutable tree nodes to the
current implementation.

Nested expansion states are retained when a parent
folder is collapsed and expanded again.

## Accessibility

- Folder and leaf interactions use native buttons.
- Folder buttons expose their expanded state.
- Enter and Space activate the focused button.
- Tab and Shift+Tab navigate between visible buttons.
- Collapsed descendants are excluded from keyboard navigation.

The current implementation does not provide the complete
ARIA treeview keyboard interaction pattern.

## Internationalization

Node labels must be translated by the consuming application.

Use stable identifiers independently of translated labels.

## Guidelines

- Use stable and unique node identifiers.
- Keep application data separate from presentation labels.
- Use folders to represent hierarchical groups.
- Use leaf items for selectable application data.
- Handle selection in the consuming component.
- Validate unknown content before using it as a specific type.

## Storybook controls

The width, maxHeight and showSelection controls belong
to the demonstration host.

They are not inputs of TreeViewComponent.

The production component exposes the items input
and the selectedItem output.
			`
			},
			source: {
				language: 'html',
				code: `<theme-tree-view
	[items]="items"
	(selectedItem)="onItemSelected($event)"
/>`
			}
		}
	},
	args: {
		items: DEFAULT_ITEMS,
		width: '24rem',
		maxHeight: 'none',
		showSelection: true,
		selectedItem: fn()
	},
	argTypes: {
		items: {
			control: 'object',
			description: 'Hierarchical collection of tree items.',
			table: {
				category: 'Inputs',
				type: {
					summary: 'TreeItems[]',
					detail: `type TreeItems = FolderItem | LeafItem<unknown>;

type FolderItem = {
	id: string;
	label: string;
	type: 'folder';
	expanded: boolean;
	children: TreeItems[];
};

type LeafItem<T> = {
	id: string;
	label: string;
	type: 'leaf';
	content: T;
};`
				}
			}
		},
		selectedItem: {
			control: false,
			description: 'Emits the selected leaf and its application data.',
			table: {
				category: 'Outputs',
				type: {
					summary: 'LeafItem<unknown>'
				}
			}
		},
		width: {
			control: 'text',
			description: 'Width of the story container.',
			table: {
				category: 'Storybook Host'
			}
		},
		maxHeight: {
			control: 'text',
			description: 'Maximum height of the story container.',
			table: {
				category: 'Storybook Host'
			}
		},
		showSelection: {
			control: 'boolean',
			description: 'Displays the selected item and its data.',
			table: {
				category: 'Storybook Host'
			}
		}
	}
};

export default meta;

type Story = StoryObj<TreeViewStoryHostComponent>;

export const Playground: Story = {};

export const LeafItems: Story = {
	args: {
		items: LEAF_ITEMS
	}
};

export const CollapsedFolders: Story = {
	args: {
		items: DEFAULT_ITEMS,
		showSelection: false
	}
};

export const ExpandedFolders: Story = {
	args: {
		items: EXPANDED_ITEMS,
		showSelection: false
	}
};

export const NestedFolders: Story = {
	args: {
		items: NESTED_ITEMS,
		showSelection: false
	},
	play: async ({ canvasElement, userEvent, step, globals }) => {
		const canvas = within(canvasElement);
		const local = expectedText(globals);

		const project = canvas.getByRole('button', {
			name: local('Project', 'Projekt')
		});

		await step('Expand the root folder', async () => {
			await expect(project).toHaveAttribute('aria-expanded', 'false');

			await userEvent.click(project);

			await expect(project).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Expand nested folders', async () => {
			await userEvent.click(
				await canvas.findByRole('button', {
					name: local('Source', 'Quellcode')
				})
			);

			await userEvent.click(
				await canvas.findByRole('button', {
					name: local('Components', 'Komponenten')
				})
			);

			await userEvent.click(
				await canvas.findByRole('button', {
					name: local('Shared', 'Gemeinsam genutzt')
				})
			);

			await expect(
				await canvas.findByRole('button', {
					name: local('Button', 'Schaltfläche')
				})
			).toBeVisible();

			await expect(
				canvas.getByRole('button', {
					name: local('Input', 'Eingabefeld')
				})
			).toBeVisible();
		});

		await step('Collapse the root folder', async () => {
			await userEvent.click(project);

			await expect(project).toHaveAttribute('aria-expanded', 'false');

			await expect(
				canvas.queryByRole('button', {
					name: local('Source', 'Quellcode')
				})
			).not.toBeInTheDocument();

			await expect(
				canvas.queryByRole('button', {
					name: local('Button', 'Schaltfläche')
				})
			).not.toBeInTheDocument();
		});

		await step('Restore the nested expansion state', async () => {
			await userEvent.click(project);

			await expect(
				await canvas.findByRole('button', {
					name: local('Button', 'Schaltfläche')
				})
			).toBeVisible();
		});
	}
};

export const Empty: Story = {
	args: {
		items: [],
		showSelection: false
	}
};

export const EmptyFolder: Story = {
	args: {
		items: [folder('empty-folder', 'Empty folder', [], true)],
		showSelection: false
	}
};

export const LongLabels: Story = {
	args: {
		items: LONG_LABEL_ITEMS,
		width: '32rem',
		showSelection: false
	}
};

export const ManyItems: Story = {
	args: {
		items: [
			folder(
				'collection',
				'Collection',
				Array.from({ length: 50 }, (_, index) => leaf(`item-${index + 1}`, `Item ${index + 1}`, index + 1)),
				true
			)
		],
		maxHeight: '20rem',
		showSelection: false
	}
};

export const NarrowLayout: Story = {
	args: {
		items: LONG_LABEL_ITEMS,
		width: '14rem',
		showSelection: false
	}
};

export const ItemSelection: Story = {
	args: {
		items: LEAF_ITEMS,
		selectedItem: fn()
	},
	play: async ({ canvasElement, userEvent, step, globals, args }) => {
		const canvas = within(canvasElement);
		const local = expectedText(globals);

		await step('Select an item with primitive data', async () => {
			await userEvent.click(
				canvas.getByRole('button', {
					name: local('Application', 'Anwendung')
				})
			);

			await expect(args.selectedItem).toHaveBeenLastCalledWith({
				id: 'application',
				label: local('Application', 'Anwendung'),
				type: 'leaf',
				content: 42
			});

			await expect(canvas.getByRole('status')).toHaveTextContent(local('Application', 'Anwendung'));
		});

		await step('Select an item with structured data', async () => {
			await userEvent.click(
				canvas.getByRole('button', {
					name: local('Configuration', 'Konfiguration')
				})
			);

			await expect(args.selectedItem).toHaveBeenLastCalledWith({
				id: 'configuration',
				label: local('Configuration', 'Konfiguration'),
				type: 'leaf',
				content: {
					enabled: true
				}
			});

			await expect(canvas.getByRole('status')).toHaveTextContent(local('Configuration', 'Konfiguration'));
		});
	}
};

export const KeyboardNavigation: Story = {
	args: {
		items: [folder('project', 'Project', [leaf('application', 'Application', 42)]), leaf('license', 'License')],
		selectedItem: fn()
	},
	play: async ({ canvasElement, userEvent, step, globals, args }) => {
		const canvas = within(canvasElement);
		const local = expectedText(globals);

		const project = canvas.getByRole('button', {
			name: local('Project', 'Projekt')
		});

		await step('Focus and expand a folder with Enter', async () => {
			await userEvent.tab();

			await expect(project).toHaveFocus();

			await userEvent.keyboard('{Enter}');

			await expect(project).toHaveAttribute('aria-expanded', 'true');
		});

		await step('Navigate to a leaf and select it with Space', async () => {
			const application = await canvas.findByRole('button', {
				name: local('Application', 'Anwendung')
			});

			await userEvent.tab();

			await expect(application).toHaveFocus();

			await userEvent.keyboard(' ');

			await expect(args.selectedItem).toHaveBeenCalledTimes(1);

			await expect(args.selectedItem).toHaveBeenLastCalledWith({
				id: 'application',
				label: local('Application', 'Anwendung'),
				type: 'leaf',
				content: 42
			});
		});

		await step('Return to the folder and collapse it with Space', async () => {
			await userEvent.tab({ shift: true });

			await expect(project).toHaveFocus();

			await userEvent.keyboard(' ');

			await expect(project).toHaveAttribute('aria-expanded', 'false');
		});

		await step('Skip hidden descendants during navigation', async () => {
			await userEvent.tab();

			await expect(
				canvas.getByRole('button', {
					name: local('License', 'Lizenz')
				})
			).toHaveFocus();
		});
	}
};
