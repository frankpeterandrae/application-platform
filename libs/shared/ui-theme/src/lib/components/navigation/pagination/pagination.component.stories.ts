/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input, model, output } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, within } from 'storybook/test';

import { expectedText, storyText } from '../../../story-text';

import { PaginationComponent } from './pagination.component';

/**
 * Storybook host managing the current page and forwarding
 * pagination events to the Storybook actions panel.
 */
@Component({
	selector: 'theme-pagination-story-host',
	imports: [PaginationComponent],
	template: `
		<theme-pagination
			[pageIndex]="pageIndex()"
			[pageCount]="pageCount()"
			[label]="text(label())"
			[previousLabel]="text(previousLabel())"
			[nextLabel]="text(nextLabel())"
			(pageChange)="changePage($event)"
		/>
	`
})
class PaginationStoryHostComponent {
	public readonly pageIndex = model(0);

	public readonly pageCount = input(5);

	public readonly label = input('Pagination');

	public readonly previousLabel = input('Previous');

	public readonly nextLabel = input('Next');

	public readonly pageChange = output<number>();

	/** @ignore */
	protected readonly text = storyText('pagination');

	/** @ignore */
	protected changePage(pageIndex: number): void {
		this.pageIndex.set(pageIndex);
		this.pageChange.emit(pageIndex);
	}
}

const meta: Meta<PaginationStoryHostComponent> = {
	title: 'Shared UI/Navigation/Pagination',
	component: PaginationStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'centered',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { PaginationComponent } from '@application-platform/shared-ui-theme';
\`\`\`

Navigates a paginated collection using zero-based page indexes.

## State

\`\`\`typescript
protected readonly pageIndex = signal(0);
protected readonly pageCount = signal(5);

protected changePage(index: number): void {
  this.pageIndex.set(index);
  // Load or select the requested page.
}
\`\`\`

Import signal from @angular/core. Supply the current index and total page count; pageChange emits the requested index. The parent owns data loading and must update pageIndex. Reset or clamp the index when the collection changes.

## Accessibility

Supply translated label, previousLabel and nextLabel strings. Navigation is hidden for fewer than two pages; previous and next are disabled at their respective boundaries. Keep focus and loading feedback meaningful when replacing page content.
				`
			},
			source: {
				code: `<theme-pagination
	[pageIndex]="pageIndex()"
	[pageCount]="pageCount()"
	label="Pagination"
	previousLabel="Previous"
	nextLabel="Next"
	(pageChange)="changePage($event)"
/>`
			}
		}
	},
	args: {
		pageIndex: 0,
		pageCount: 5,
		label: 'Pagination',
		previousLabel: 'Previous',
		nextLabel: 'Next',
		pageChange: fn()
	},
	argTypes: {
		pageIndex: {
			control: {
				type: 'number',
				min: 0,
				step: 1
			},
			description: 'Zero-based index of the currently displayed page.',
			table: {
				type: {
					summary: 'number'
				},
				category: 'Inputs'
			}
		},
		pageCount: {
			control: {
				type: 'number',
				min: 0,
				step: 1
			},
			description: 'Total number of available pages. Navigation is ' + 'hidden when the page count is less than two.',
			table: {
				type: {
					summary: 'number'
				},
				category: 'Inputs'
			}
		},
		label: {
			control: 'text',
			description: 'Accessible name of the pagination navigation landmark.',
			table: {
				type: {
					summary: 'string'
				},
				category: 'Inputs'
			}
		},
		previousLabel: {
			control: 'text',
			description: 'Label of the previous page button.',
			table: {
				type: {
					summary: 'string'
				},
				category: 'Inputs'
			}
		},
		nextLabel: {
			control: 'text',
			description: 'Label of the next page button.',
			table: {
				type: {
					summary: 'string'
				},
				category: 'Inputs'
			}
		},
		pageChange: {
			control: false,
			description: 'Emits the requested zero-based page index.',
			table: {
				type: {
					summary: 'number'
				},
				category: 'Outputs'
			}
		},
		pageIndexChange: {
			control: false,
			table: {
				disable: true
			}
		}
	}
};

export default meta;

type Story = StoryObj<PaginationStoryHostComponent>;

export const Playground: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Interactive pagination with configurable page count, ' + 'current page and navigation labels.'
			}
		}
	}
};

export const FirstPage: Story = {
	args: {
		pageIndex: 0
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays the first page with the previous button disabled.'
			}
		}
	}
};

export const MiddlePage: Story = {
	args: {
		pageIndex: 2
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays a page with both navigation buttons enabled.'
			}
		}
	}
};

export const LastPage: Story = {
	args: {
		pageIndex: 4
	},
	parameters: {
		docs: {
			description: {
				story: 'Displays the last page with the next button disabled.'
			}
		}
	}
};

export const SinglePage: Story = {
	args: {
		pageIndex: 0,
		pageCount: 1
	},
	parameters: {
		docs: {
			description: {
				story: 'Navigation is intentionally hidden when only one page exists.'
			}
		}
	}
};

export const EmptyCollection: Story = {
	args: {
		pageIndex: 0,
		pageCount: 0
	},
	parameters: {
		docs: {
			description: {
				story: 'Navigation is intentionally hidden when no pages exist.'
			}
		}
	}
};

export const ManyPages: Story = {
	args: {
		pageIndex: 124,
		pageCount: 250
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates pagination with a large number of pages.'
			}
		}
	}
};

export const PageNavigation: Story = {
	args: {
		pageIndex: 0,
		pageCount: 3,
		pageChange: fn()
	},
	parameters: {
		docs: {
			description: {
				story:
					'Demonstrates the complete page navigation cycle ' +
					'and verifies the integration between the pagination ' +
					'component and its parent.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals, args }) => {
		const local = expectedText(globals);

		const navigation = await canvas.findByRole('navigation', {
			name: local('Pagination', 'Seitennavigation')
		});

		const controls = within(navigation);

		const previous = await controls.findByRole('button', {
			name: local('Previous', 'Zurück')
		});

		const next = await controls.findByRole('button', {
			name: local('Next', 'Weiter')
		});

		await step('Verify the initial page', async () => {
			await expect(controls.getByText('1 / 3')).toBeVisible();

			await expect(previous).toBeDisabled();
			await expect(next).toBeEnabled();
		});

		await step('Navigate to the second page', async () => {
			await userEvent.click(next);

			await expect(await controls.findByText('2 / 3')).toBeVisible();

			await expect(args.pageChange).toHaveBeenLastCalledWith(1);

			await expect(previous).toBeEnabled();
			await expect(next).toBeEnabled();
		});

		await step('Navigate to the last page', async () => {
			await userEvent.click(next);

			await expect(await controls.findByText('3 / 3')).toBeVisible();

			await expect(args.pageChange).toHaveBeenLastCalledWith(2);

			await expect(next).toBeDisabled();
		});

		await step('Navigate back to the first page', async () => {
			await userEvent.click(previous);

			await expect(await controls.findByText('2 / 3')).toBeVisible();

			await userEvent.click(previous);

			await expect(await controls.findByText('1 / 3')).toBeVisible();

			await expect(args.pageChange).toHaveBeenLastCalledWith(0);

			await expect(previous).toBeDisabled();
			await expect(next).toBeEnabled();
		});
	}
};

export const KeyboardNavigation: Story = {
	args: {
		pageIndex: 1,
		pageCount: 5,
		pageChange: fn()
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates keyboard navigation using Tab, Enter ' + 'and Space with native button semantics.'
			}
		}
	},
	play: async ({ canvas, userEvent, step, globals, args }) => {
		const local = expectedText(globals);

		const navigation = await canvas.findByRole('navigation', {
			name: local('Pagination', 'Seitennavigation')
		});

		const controls = within(navigation);

		const previous = await controls.findByRole('button', {
			name: local('Previous', 'Zurück')
		});

		const next = await controls.findByRole('button', {
			name: local('Next', 'Weiter')
		});

		await step('Navigate between buttons using Tab', async () => {
			await userEvent.tab();
			await expect(previous).toHaveFocus();

			await userEvent.tab();
			await expect(next).toHaveFocus();
		});

		await step('Navigate forward using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(await controls.findByText('3 / 5')).toBeVisible();

			await expect(args.pageChange).toHaveBeenLastCalledWith(2);
		});

		await step('Navigate backward using Space', async () => {
			await userEvent.tab({ shift: true });

			await expect(previous).toHaveFocus();

			await userEvent.keyboard(' ');

			await expect(await controls.findByText('2 / 5')).toBeVisible();

			await expect(args.pageChange).toHaveBeenLastCalledWith(1);
		});
	}
};
