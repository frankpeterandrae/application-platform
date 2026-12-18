/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { OverlayRef } from '@angular/cdk/overlay';
import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';

import { type DialogConfigModel, DialogType } from '../../../model';
import { expectedText, storyText } from '../../../story-text';
import { ButtonComponent } from '../../actions/button/button.component';

import { DialogService } from './dialog-service';
import { DIALOG_DATA } from './dialog-tokens';
import { DialogComponent } from './dialog.component';

type DialogAction = 'No action' | 'Accepted' | 'Declined' | 'Closed';

interface DialogStoryData {
	darkSurface: boolean;
	longContent: boolean;
	projectedContent: boolean;
}

const DIALOG_TYPES = Object.values(DialogType);

/**
 * Demonstrates a custom dialog component using injected component data
 * and content projection.
 */
@Component({
	selector: 'theme-dialog-story-content',
	imports: [DialogComponent, TranslocoPipe],
	template: `
		<theme-dialog [darkSurface]="data?.darkSurface ?? false">
			@if (data?.projectedContent) {
				<section class="fpa-p-1">
					<p class="fpa-paragraph">
						{{ 'storybook.dialog.projectedContent' | transloco }}
					</p>

					<dl>
						<dt>
							{{ 'storybook.dialog.projectName' | transloco }}
						</dt>
						<dd>Application Platform</dd>

						<dt>
							{{ 'storybook.dialog.projectStatus' | transloco }}
						</dt>
						<dd>
							{{ 'storybook.dialog.active' | transloco }}
						</dd>
					</dl>
				</section>
			}

			@if (data?.longContent) {
				@for (paragraph of paragraphs; track paragraph) {
					<p class="fpa-paragraph">
						{{ paragraph }}.
						{{ 'storybook.dialog.longContent' | transloco }}
					</p>
				}
			}
		</theme-dialog>
	`
})
class DialogStoryContentComponent {
	protected readonly data = (inject(DIALOG_DATA) as DialogConfigModel<DialogStoryData>).componentData;

	protected readonly paragraphs = Array.from({ length: 20 }, (_, index) => index + 1);
}

/**
 * Storybook host demonstrating the public DialogService API.
 */
@Component({
	selector: 'theme-dialog-story-host',
	imports: [ButtonComponent],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-2" style="align-items: center; justify-content: center; min-height: 24rem;">
			<theme-button [buttonText]="text('Open dialog')" (buttonClick)="openDialog()" />

			<p role="status" class="fpa-paragraph">
				{{ text('Last action') }}:
				{{ text(lastAction()) }}
			</p>
		</div>
	`
})
class DialogStoryHostComponent {
	private readonly dialogService = inject(DialogService);

	private readonly destroyRef = inject(DestroyRef);

	private overlayRef?: OverlayRef;

	/** @ignore */
	protected readonly text = storyText('dialog');

	/** @ignore */
	protected readonly lastAction = signal<DialogAction>('No action');

	/** Dialog type. */
	public readonly type = input<DialogType>(DialogType.INFO);

	/** Dialog heading. */
	public readonly title = input('Information');

	/** Optional dialog content. */
	public readonly content = input<string | undefined>('This dialog provides additional information.');

	/** Optional custom confirmation label. */
	public readonly acceptText = input<string | undefined>();

	/** Optional custom cancellation label. */
	public readonly declineText = input<string | undefined>();

	/** Whether clicking the backdrop closes the dialog. */
	public readonly closeOnBackdrop = input(true);

	/** Preferred overlay width. */
	public readonly width = input<string | undefined>();

	/** Maximum overlay width. */
	public readonly maxWidth = input<string | undefined>();

	/** Maximum overlay height. */
	public readonly maxHeight = input<string | undefined>();

	/** Uses the alternative dialog surface. */
	public readonly darkSurface = input(false);

	/** Demonstrates scrolling with extensive content. */
	public readonly longContent = input(false);

	/** Demonstrates custom projected content. */
	public readonly projectedContent = input(false);

	constructor() {
		this.destroyRef.onDestroy(() => {
			this.overlayRef?.dispose();
		});
	}

	/**
	 * Opens a dialog using the current Storybook arguments.
	 */
	protected openDialog(): void {
		this.overlayRef?.dispose();
		this.lastAction.set('No action');

		const data: DialogConfigModel<DialogStoryData> = {
			componentData: {
				darkSurface: this.darkSurface(),
				longContent: this.longContent(),
				projectedContent: this.projectedContent()
			},
			settings: {
				type: this.type(),
				title: this.text(this.title()),
				content: this.text(this.content()),
				acceptText: this.text(this.acceptText()),
				declineText: this.text(this.declineText()),
				closeOnBackdrop: this.closeOnBackdrop(),
				width: this.width(),
				maxWidth: this.maxWidth(),
				maxHeight: this.maxHeight(),
				onAccept: () => this.lastAction.set('Accepted'),
				onDecline: () => this.lastAction.set('Declined'),
				onClose: () => this.lastAction.set('Closed')
			}
		};

		if (this.darkSurface() || this.longContent() || this.projectedContent()) {
			this.overlayRef = this.dialogService.open(DialogStoryContentComponent, data);
		} else {
			this.overlayRef = this.dialogService.open(DialogComponent, data);
		}
	}
}

const meta: Meta<DialogStoryHostComponent> = {
	title: 'Shared UI/Feedback/Dialog',
	component: DialogStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: `
## Import

\`\`\`typescript
import { DialogComponent, DialogService, DialogType, type DialogConfigModel, DIALOG_DATA } from '@application-platform/shared/ui-theme';
\`\`\`

Opens informational and confirmation dialogs through Angular CDK Overlay.

## Service usage

\`\`\`typescript
private readonly dialogService = inject(DialogService);

protected openDialog(): void {
  this.dialogService.open(DialogComponent, {
    componentData: undefined,
    settings: {
      type: DialogType.CONFIRM,
      title: 'Confirm action',
      content: 'Continue?',
      onAccept: () => this.confirmAction()
    }
  });
}
\`\`\`

Import inject from @angular/core. Supply translated title and content and implement the application callback. DialogService is provided in root. Do not render DialogComponent directly outside the service injection context.

## Configuration and lifecycle

DialogConfigModel contains componentData and settings. Settings support type, title, content, acceptText, declineText, onAccept, onDecline, onClose, closeOnBackdrop, width, maxWidth and maxHeight.

Default dimensions are 50vw, 90vw maximum width and 90dvh maximum height. Backdrop dismissal is enabled unless closeOnBackdrop is false. Accept, decline and close invoke their corresponding callback and dispose the overlay. open returns an OverlayRef; dispose it when an owning feature is destroyed if the dialog is still open. Direct disposal does not invoke onClose.

## Custom content

Open a custom Angular component through DialogService and import DialogComponent into it. Read the injected configuration using inject(DIALOG_DATA) and project content into theme-dialog. darkSurface is a DialogComponent input; longContent and projectedContent are demonstration-only controls.

## Accessibility

Provide a meaningful title and clear action labels. The dialog uses CDK focus trapping and handles Escape. Backdrop configuration does not disable Escape. Do not assume a centralized dialog stack or automatic restoration for every workflow; those improvements are tracked separately.
				`
			},
			source: {
				language: 'typescript',
				code: `this.dialogService.open(DialogComponent, {
	componentData: undefined,
	settings: {
		title: 'Confirm action',
		type: DialogType.CONFIRM,
		content: 'Are you sure you want to continue?',
		onAccept: () => this.confirmAction(),
		onDecline: () => this.cancelAction(),
		onClose: () => this.closeAction()
	}
});`
			}
		}
	},
	args: {
		type: DialogType.INFO,
		title: 'Information',
		content: 'This dialog provides additional information.',
		closeOnBackdrop: true,
		darkSurface: false,
		longContent: false,
		projectedContent: false
	},
	argTypes: {
		type: {
			control: 'select',
			options: DIALOG_TYPES,
			description: 'Dialog type.',
			table: {
				category: 'Dialog Settings'
			}
		},
		title: {
			control: 'text',
			description: 'Dialog heading.',
			table: {
				category: 'Dialog Settings'
			}
		},
		content: {
			control: 'text',
			description: 'Optional plain text content.',
			table: {
				category: 'Dialog Settings'
			}
		},
		acceptText: {
			control: 'text',
			description: 'Overrides the default confirmation label.',
			if: {
				arg: 'type',
				eq: DialogType.CONFIRM
			},
			table: {
				category: 'Dialog Settings'
			}
		},
		declineText: {
			control: 'text',
			description: 'Overrides the default cancellation label.',
			if: {
				arg: 'type',
				eq: DialogType.CONFIRM
			},
			table: {
				category: 'Dialog Settings'
			}
		},
		closeOnBackdrop: {
			control: 'boolean',
			description: 'Allows dismissal by clicking the backdrop.',
			table: {
				category: 'Dialog Settings'
			}
		},
		width: {
			control: 'text',
			description: 'Preferred CSS width of the overlay.',
			table: {
				category: 'Dimensions',
				defaultValue: {
					summary: '50vw'
				}
			}
		},
		maxWidth: {
			control: 'text',
			description: 'Maximum CSS width of the overlay.',
			table: {
				category: 'Dimensions',
				defaultValue: {
					summary: '90vw'
				}
			}
		},
		maxHeight: {
			control: 'text',
			description: 'Maximum CSS height of the overlay.',
			table: {
				category: 'Dimensions',
				defaultValue: {
					summary: '90dvh'
				}
			}
		},
		darkSurface: {
			control: 'boolean',
			description: 'Uses the alternative dialog surface.',
			table: {
				category: 'Appearance'
			}
		},
		longContent: {
			control: 'boolean',
			description: 'Projects extensive example content.',
			table: {
				category: 'Storybook Host'
			}
		},
		projectedContent: {
			control: 'boolean',
			description: 'Projects structured example content.',
			table: {
				category: 'Storybook Host'
			}
		}
	}
};

export default meta;

type Story = StoryObj<DialogStoryHostComponent>;

export const Playground: Story = {};

export const Information: Story = {
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates a basic informational dialog ' + 'with localized close actions.'
			}
		}
	}
};

export const Confirmation: Story = {
	args: {
		type: DialogType.CONFIRM,
		title: 'Confirm action',
		content: 'Are you sure you want to continue?'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates confirmation and cancellation ' + 'using the configured dialog callbacks.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const trigger = await canvas.findByRole('button', {
			name: local('Open dialog', 'Dialog öffnen')
		});

		const dialogName = local('Confirm action', 'Aktion bestätigen');

		await step('Confirm the action', async () => {
			await userEvent.click(trigger);

			const dialog = await body.findByRole('dialog', {
				name: dialogName
			});

			await expect(dialog).toBeVisible();

			await userEvent.click(
				within(dialog).getByRole('button', {
					name: local('Confirm', 'Bestätigen')
				})
			);

			await waitFor(async () => {
				await expect(dialog).not.toBeInTheDocument();
			});

			await expect(canvas.getByRole('status')).toHaveTextContent(local('Accepted', 'Bestätigt'));
		});

		await step('Cancel the action', async () => {
			await userEvent.click(trigger);

			const dialog = await body.findByRole('dialog', {
				name: dialogName
			});

			await userEvent.click(
				within(dialog).getByRole('button', {
					name: local('Cancel', 'Abbrechen')
				})
			);

			await waitFor(async () => {
				await expect(dialog).not.toBeInTheDocument();
			});

			await expect(canvas.getByRole('status')).toHaveTextContent(local('Declined', 'Abgebrochen'));
		});
	}
};

export const CustomActionLabels: Story = {
	args: {
		type: DialogType.CONFIRM,
		title: 'Delete item',
		content: 'Do you really want to delete this item?',
		acceptText: 'Delete',
		declineText: 'Keep item'
	},
	parameters: {
		docs: {
			description: {
				story: 'Overrides the default action labels with ' + 'descriptions specific to the current operation.'
			}
		}
	}
};

export const CustomDimensions: Story = {
	args: {
		title: 'Wide dialog',
		content: 'This dialog demonstrates custom dimensions.',
		width: '56rem',
		maxWidth: '90vw',
		maxHeight: '85dvh'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates configurable overlay dimensions ' + 'while preserving viewport constraints.'
			}
		}
	}
};

export const LongContent: Story = {
	args: {
		title: 'Long content',
		content: undefined,
		longContent: true,
		width: '40rem',
		maxHeight: '70dvh'
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates the current scrolling behavior ' + 'with extensive projected content.'
			}
		}
	}
};

export const ProjectedContent: Story = {
	args: {
		title: 'Project information',
		content: undefined,
		projectedContent: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates opening a custom component ' + 'with injected component data and content projection.'
			}
		}
	}
};

export const PersistentDialog: Story = {
	args: {
		title: 'Persistent dialog',
		content: 'Clicking outside this dialog does not close it.',
		closeOnBackdrop: false
	},
	parameters: {
		docs: {
			description: {
				story: 'Disables dismissal through backdrop clicks. ' + 'Explicit close actions and Escape remain available.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		await userEvent.click(
			await canvas.findByRole('button', {
				name: local('Open dialog', 'Dialog öffnen')
			})
		);

		const dialog = await body.findByRole('dialog', {
			name: local('Persistent dialog', 'Persistenter Dialog')
		});

		await step('Click the backdrop without closing the dialog', async () => {
			const backdrop = canvasElement.ownerDocument.querySelector('.cdk-overlay-backdrop');

			if (!(backdrop instanceof HTMLElement)) {
				throw new TypeError('Dialog backdrop was not found.');
			}

			await userEvent.click(backdrop);

			await expect(dialog).toBeVisible();
		});

		await step('Dismiss the dialog explicitly', async () => {
			const buttons = within(dialog).getAllByRole('button', {
				name: local('Close', 'Schließen')
			});

			const closeButton = buttons.at(-1);

			if (!closeButton) {
				throw new Error('Dialog close button was not found.');
			}

			await userEvent.click(closeButton);

			await waitFor(async () => {
				await expect(dialog).not.toBeInTheDocument();
			});

			await expect(canvas.getByRole('status')).toHaveTextContent(local('Closed', 'Geschlossen'));
		});
	}
};

export const DarkSurface: Story = {
	args: {
		title: 'Dark surface',
		content: 'This dialog uses the alternative surface styling.',
		darkSurface: true
	},
	parameters: {
		docs: {
			description: {
				story: 'Demonstrates the alternative surface styling ' + 'provided by the darkSurface input.'
			}
		}
	}
};

export const KeyboardNavigation: Story = {
	args: {
		type: DialogType.CONFIRM,
		title: 'Confirm action',
		content: 'Are you sure you want to continue?'
	},
	parameters: {
		docs: {
			description: {
				story: 'Verifies initial focus, focus trapping, ' + 'Escape dismissal and focus restoration.'
			}
		}
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);

		const trigger = await canvas.findByRole('button', {
			name: local('Open dialog', 'Dialog öffnen')
		});

		await step('Open the dialog using the keyboard', async () => {
			await userEvent.tab();
			await expect(trigger).toHaveFocus();

			await userEvent.keyboard('{Enter}');
		});

		const dialog = await body.findByRole('dialog', {
			name: local('Confirm action', 'Aktion bestätigen')
		});

		const controls = within(dialog);

		const closeButton = controls.getByRole('button', {
			name: local('Close', 'Schließen')
		});

		const declineButton = controls.getByRole('button', {
			name: local('Cancel', 'Abbrechen')
		});

		const acceptButton = controls.getByRole('button', {
			name: local('Confirm', 'Bestätigen')
		});

		await step('Move initial focus into the dialog', async () => {
			await waitFor(async () => {
				await expect(closeButton).toHaveFocus();
			});
		});

		await step('Navigate through the dialog actions', async () => {
			await userEvent.tab();
			await expect(declineButton).toHaveFocus();

			await userEvent.tab();
			await expect(acceptButton).toHaveFocus();
		});

		await step('Keep keyboard focus inside the dialog', async () => {
			await userEvent.tab();

			await waitFor(async () => {
				await expect(closeButton).toHaveFocus();
			});

			await userEvent.tab({ shift: true });

			await waitFor(async () => {
				await expect(acceptButton).toHaveFocus();
			});
		});

		await step('Close with Escape and restore focus', async () => {
			await userEvent.keyboard('{Escape}');

			await waitFor(async () => {
				await expect(dialog).not.toBeInTheDocument();
				await expect(trigger).toHaveFocus();
			});

			await expect(canvas.getByRole('status')).toHaveTextContent(local('Closed', 'Geschlossen'));
		});
	}
};
