/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, DestroyRef, inject, input, signal, TemplateRef, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { map, timer } from 'rxjs';
import { expect, waitFor, within } from 'storybook/test';

import { ButtonColorDefinition } from '../../../enums';
import { expectedText, storyText } from '../../../story-text';
import { ButtonComponent } from '../../actions/button/button.component';
import { InputComponent } from '../../forms/input/input.component';

import type { DialogCustomAction } from './dialog-action.model';
import type { DialogTemplateContext } from './dialog-config.model';
import { DialogHubService } from './dialog-hub.service';
import type { DialogRef } from './dialog-ref';
import { DialogAction } from './dialog-result.model';
import { DialogConfirmStrategy, DialogType } from './dialog-type.enum';

type DialogScenario = 'default' | 'form' | 'additional' | 'template' | 'long' | 'stacked' | 'controlled';

@Component({
	selector: 'theme-dialog-story-host',
	imports: [ButtonComponent, InputComponent, ReactiveFormsModule, TranslocoPipe],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-flex-align-items-center fpa-gap-1 fpa-p-2">
			<theme-button [buttonText]="text('Open dialog')" (buttonClick)="openDialog()" />

			@if (result(); as value) {
				<output role="status">{{ value }}</output>
			}
		</div>

		<ng-template #formContent>
			<theme-input [label]="'storybook.dialog.projectName' | transloco" [formControl]="projectName" />

			@if (preview(); as value) {
				<p role="status" class="fpa-mt-1">
					{{ value }}
				</p>
			}
		</ng-template>

		<ng-template #templateContent let-project>
			<dl>
				<dt>{{ 'storybook.dialog.projectName' | transloco }}</dt>
				<dd>{{ project }}</dd>

				<dt>{{ 'storybook.dialog.projectStatus' | transloco }}</dt>
				<dd>{{ 'storybook.dialog.active' | transloco }}</dd>
			</dl>
		</ng-template>

		<ng-template #longContent>
			@for (paragraph of paragraphs; track $index) {
				<p class="fpa-paragraph">
					{{ 'storybook.dialog.longContent' | transloco }}
				</p>
			}
		</ng-template>
	`
})
class DialogHubStoryHostComponent {
	private readonly hub = inject(DialogHubService);

	private dialogRef?: Pick<DialogRef, 'close'>;
	private confirmationRef?: DialogRef<void>;

	protected readonly text = storyText('dialog');

	protected readonly result = signal<string | undefined>(undefined);
	protected readonly preview = signal<string | undefined>(undefined);

	protected readonly paragraphs = Array.from({ length: 20 }, (_, index) => index);

	protected readonly projectName = new FormControl('', {
		nonNullable: true,
		validators: [Validators.required, Validators.pattern(/\S/)]
	});

	private readonly projectStatus = toSignal(this.projectName.statusChanges, {
		initialValue: this.projectName.status
	});

	private readonly formContent = viewChild.required<TemplateRef<DialogTemplateContext>>('formContent');

	private readonly templateContent = viewChild.required<TemplateRef<DialogTemplateContext<string>>>('templateContent');

	private readonly longContent = viewChild.required<TemplateRef<DialogTemplateContext>>('longContent');

	public readonly type = input<DialogType>(DialogType.INFO);
	public readonly title = input('Information');
	public readonly content = input('This dialog provides additional information.');

	public readonly showCloseButton = input(true);
	public readonly closeOnEscape = input(true);
	public readonly closeOnBackdrop = input<boolean>();

	public readonly width = input<string>();
	public readonly maxWidth = input<string>();
	public readonly maxHeight = input<string>();

	public readonly confirmLabel = input<string>();
	public readonly cancelLabel = input<string>();
	public readonly confirmColor = input<ButtonColorDefinition>();

	public readonly scenario = input<DialogScenario>('default');

	private readonly translatedTitle = computed(() => this.text(this.title()));
	private readonly translatedContent = computed(() => this.text(this.content()));

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this.confirmationRef?.close();
			this.dialogRef?.close();
		});
	}

	/**
	 * Opens a dialog using the current Storybook controls.
	 */
	protected openDialog(): void {
		this.confirmationRef?.close();
		this.dialogRef?.close();

		this.result.set(undefined);
		this.preview.set(undefined);

		switch (this.scenario()) {
			case 'form':
			case 'additional':
			case 'stacked':
				this.openFormDialog();
				return;
			case 'template':
				this.openTemplateDialog();
				return;
			case 'long':
				this.openLongDialog();
				return;
			case 'controlled':
				this.openControlledDialog();
				return;
			case 'default':
				break;
		}

		const type = this.type();
		const confirmLabel = this.confirmLabel();
		const cancelLabel = this.cancelLabel();

		const options = {
			title: this.translatedTitle,
			content: this.translatedContent,
			showCloseButton: this.showCloseButton(),
			closeOnEscape: this.closeOnEscape(),
			closeOnBackdrop: this.closeOnBackdrop(),
			width: this.width(),
			maxWidth: this.maxWidth(),
			maxHeight: this.maxHeight(),
			actions: {
				confirm: {
					label: confirmLabel === undefined ? undefined : computed(() => this.text(confirmLabel)),
					color: this.confirmColor()
				},
				cancel: cancelLabel === undefined ? undefined : { label: computed(() => this.text(cancelLabel)) }
			}
		};

		if (type === DialogType.FORM) {
			const ref = this.hub.open<undefined, void>({
				...options,
				type,
				confirmStrategy: DialogConfirmStrategy.AUTOMATIC
			});

			ref.setResultProvider(() => undefined);

			this.dialogRef = ref;
			return;
		}

		this.dialogRef = this.hub.open({
			...options,
			type
		});
	}

	/**
	 * Opens an editable form with reactive validation and typed result data.
	 */
	private openFormDialog(): void {
		this.projectName.reset('');

		const ref = this.hub.open<undefined, string>({
			type: DialogType.FORM,
			title: this.translatedTitle,
			content: this.formContent(),
			confirmStrategy: DialogConfirmStrategy.AUTOMATIC,
			actions: {
				additional: this.createAdditionalActions()
			}
		});

		this.dialogRef = ref;

		ref.setResultProvider(() => this.projectName.value.trim());
		ref.setConfirmGuard(() => this.projectStatus() === 'VALID');

		ref.closed.subscribe((result) => {
			if (result.action === DialogAction.CONFIRM) {
				this.result.set(result.data);
			}
		});
	}

	/**
	 * Creates additional actions for the selected form scenario.
	 */
	private createAdditionalActions(): readonly DialogCustomAction<string>[] {
		if (this.scenario() === 'additional') {
			return [
				{
					id: 'preview',
					label: computed(() => this.text('Project information')),
					color: ButtonColorDefinition.INFO,
					disabled: computed(() => this.projectStatus() !== 'VALID'),
					callback: (value) => this.preview.set(value)
				}
			];
		}

		if (this.scenario() === 'stacked') {
			return [
				{
					id: 'delete',
					label: computed(() => this.text('Delete')),
					color: ButtonColorDefinition.DANGER,
					callback: (value) => this.openDeleteConfirmation(value)
				}
			];
		}

		return [];
	}

	/**
	 * Opens a confirmation above the existing form dialog.
	 */
	private openDeleteConfirmation(value: string): void {
		const ref = this.hub.open({
			type: DialogType.CONFIRM,
			title: computed(() => this.text('Delete item')),
			content: computed(() => this.text('Do you really want to delete this item?')),
			actions: {
				confirm: {
					label: computed(() => this.text('Delete')),
					color: ButtonColorDefinition.DANGER
				},
				cancel: {
					label: computed(() => this.text('Keep item'))
				}
			}
		});

		this.confirmationRef = ref;

		ref.closed.subscribe((result) => {
			if (result.action === DialogAction.CONFIRM) {
				this.result.set(value);
				this.dialogRef?.close();
			}
		});
	}

	/**
	 * Demonstrates a template with typed context data.
	 */
	private openTemplateDialog(): void {
		this.dialogRef = this.hub.open<string>({
			type: DialogType.INFO,
			title: this.translatedTitle,
			content: this.templateContent(),
			data: 'Application Platform'
		});
	}

	/**
	 * Demonstrates independently scrollable dialog content.
	 */
	private openLongDialog(): void {
		this.dialogRef = this.hub.open({
			type: DialogType.INFO,
			title: this.translatedTitle,
			content: this.longContent(),
			maxHeight: '60dvh'
		});
	}

	/**
	 * Simulates an asynchronous operation before closing the dialog.
	 */
	private openControlledDialog(): void {
		this.dialogRef = this.hub.open({
			type: DialogType.CONFIRM,
			title: this.translatedTitle,
			content: this.translatedContent,
			confirmStrategy: DialogConfirmStrategy.CONTROLLED,
			actions: {
				onConfirm: () => timer(2000).pipe(map(() => true))
			}
		});
	}
}

const meta: Meta<DialogHubStoryHostComponent> = {
	title: 'Shared UI/Feedback/Dialog Hub',
	component: DialogHubStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'centered',
		docs: {
			description: {
				component: `
The Dialog Hub provides centralized management of modal dialogs using Angular CDK Overlay.

It manages dialog stacking, focus restoration, keyboard interaction,
scroll locking and typed dialog results.

Open dialogs through the DialogHubService. The DialogComponent
is created automatically by the service.

## Dialog types

| Type | Purpose | Default actions |
| --- | --- | --- |
| INFO | Informational messages | OK |
| SUCCESS | Successful operations | OK |
| WARNING | Potentially unexpected consequences | OK |
| ERROR | Failed operations | OK |
| CONFIRM | Decisions requiring explicit confirmation | Cancel, Confirm |
| FORM | Editing and collecting data | Cancel, Save |

Message dialogs display a semantic status icon.
Form dialogs provide a neutral header without a status icon.

## Imports

\`\`\`typescript
import { DestroyRef, inject } from '@angular/core';

import {
	ButtonColorDefinition,
	DIALOG_HUB_DATA,
	DialogAction,
	DialogConfirmStrategy,
	DialogHubService,
	DialogRef,
	DialogType,
	type DialogConfig,
	type DialogResult
} from '@application-platform/shared-ui-theme';
\`\`\`

DialogHubService is provided in root.
Import only the types and services required by the consuming component.

## Basic usage

Inject DialogHubService into the owning component.

\`\`\`typescript
private readonly dialogHub = inject(DialogHubService);

protected openInformation(): void {
	this.dialogHub.open({
		type: DialogType.INFO,
		title: this.informationTitle,
		content: this.informationMessage
	});
}
\`\`\`

Titles, message content and action labels support static strings
and reactive Angular signals.

## Confirmation dialogs

\`\`\`typescript
const ref = this.dialogHub.open({
	type: DialogType.CONFIRM,
	title: this.deleteTitle,
	content: this.deleteMessage,
	actions: {
		confirm: {
			label: this.deleteLabel,
			color: ButtonColorDefinition.DANGER
		}
	}
});

ref.closed.subscribe((result) => {
	if (result.action === DialogAction.CONFIRM) {
		this.deleteItem();
	}
});
\`\`\`

The calling component owns the business logic and decides how
to process the result.

## Content variants

| Content | Usage |
| --- | --- |
| string | Static text |
| Signal<string> | Reactive text |
| TemplateRef | Angular template with contextual data |
| Component | Dynamically created Angular component |

Templates receive the configured data through both the implicit
template context and the named data property.

Dynamic components can inject DIALOG_HUB_DATA and DialogRef.

## Form dialogs

Form dialogs support typed result data and reactive validation.

\`\`\`typescript
const ref = this.dialogHub.open<undefined, string>({
	type: DialogType.FORM,
	title: this.editorTitle,
	content: this.editorTemplate(),
	confirmStrategy: DialogConfirmStrategy.AUTOMATIC
});

ref.setResultProvider(() => this.name.value.trim());
ref.setConfirmGuard(() => this.valid());

ref.closed.subscribe((result) => {
	if (result.action === DialogAction.CONFIRM) {
		this.processName(result.data);
	}
});
\`\`\`

The confirmation action remains disabled until a result provider
has been registered and all confirmation conditions are satisfied.

Use reactive signals inside guards when their state changes
while the dialog is open.

## Confirmation strategies

| Strategy | Behavior |
| --- | --- |
| AUTOMATIC | Closes immediately after successful validation |
| CONTROLLED | Waits for the confirmation callback to emit true |

Message dialogs use automatic confirmation by default.
Form dialogs use controlled confirmation by default.

### Asynchronous confirmation

\`\`\`typescript
this.dialogHub.open({
	type: DialogType.CONFIRM,
	title: this.confirmTitle,
	content: this.confirmMessage,
	confirmStrategy: DialogConfirmStrategy.CONTROLLED,
	actions: {
		onConfirm: () => this.saveChanges()
	}
});
\`\`\`

The callback returns an Observable<boolean>.

While confirmation is pending:

- The confirmation button displays a spinner.
- Dialog actions are disabled.
- Keyboard and backdrop dismissal are blocked.
- The dialog exposes its busy state through aria-busy.

The dialog closes when the observable emits true.
An unsuccessful result, an error or completion without a value
leaves the dialog open.

## Additional actions

Additional actions appear separately from the standard
cancel and confirmation actions.

\`\`\`typescript
actions: {
	additional: [
		{
			id: 'delete',
			label: this.deleteLabel,
			color: ButtonColorDefinition.DANGER,
			callback: (data) => this.openDeleteConfirmation(data)
		}
	]
}
\`\`\`

Each additional action requires a unique identifier.
Executing an additional action does not automatically close
the current dialog.

## Dialog configuration

| Property | Default |
| --- | --- |
| width | 30rem for messages, 48rem for forms |
| maxWidth | 90vw |
| maxHeight | 90dvh |
| showCloseButton | true |
| closeOnEscape | true |
| closeOnBackdrop | true for messages, false for forms |

Custom dimensions accept CSS length values.

Long content scrolls independently while the header
and footer remain visible.

## Dialog stacking

Opening another dialog preserves the underlying dialog,
including its component instances and form state.

Only the topmost dialog is interactive.

Closing the topmost dialog restores interaction and focus
to the previous dialog. Closing the final dialog restores
focus to the original trigger when available.

## Dialog reference

| Member | Purpose |
| --- | --- |
| closed | Observable emitting the final dialog result |
| busy | Reactive confirmation state |
| isClosed | Indicates whether the dialog has finished |
| canConfirm | Current confirmation availability |
| canCancel | Current cancellation availability |
| canDismiss | Current dismissal availability |
| setResultProvider() | Registers the current result data |
| setConfirmGuard() | Controls confirmation availability |
| setDismissGuard() | Controls dismissal availability |
| confirm() | Requests confirmation |
| cancel() | Requests cancellation |
| close() | Forces programmatic closure |

## Lifecycle and cleanup

The closed observable completes after the dialog is disposed.

Close owned dialogs when their owning feature is destroyed.

\`\`\`typescript
inject(DestroyRef).onDestroy(() => {
	this.dialogRef?.close();
});
\`\`\`

The service also exposes openCount, hasOpenDialogs and closeAll().

## Accessibility

- Accessible dialog name through its heading.
- Focus containment within the active dialog.
- Focus restoration after closing.
- Configurable Escape and backdrop dismissal.
- Inactive underlying dialogs during nested interactions.
- Reduced-motion support for the confirmation spinner.
- Reactive busy state during asynchronous confirmation.

## Storybook controls

The Playground demonstrates configurable dialog properties.
Dedicated scenarios demonstrate forms, template content,
additional actions, scrolling, nested dialogs and asynchronous
confirmation using predefined configurations.
`
			}
		}
	},
	args: {
		type: DialogType.INFO,
		title: 'Information',
		content: 'This dialog provides additional information.',
		showCloseButton: true,
		closeOnEscape: true
	},
	argTypes: {
		type: {
			control: 'select',
			options: Object.values(DialogType),
			description: 'Determines the dialog appearance and default actions.'
		},
		title: {
			control: 'text',
			description: 'Accessible dialog title.'
		},
		content: {
			control: 'text',
			description: 'Text displayed inside the dialog.'
		},
		showCloseButton: {
			control: 'boolean',
			description: 'Displays the close button in the header.'
		},
		closeOnEscape: {
			control: 'boolean',
			description: 'Allows dismissal using Escape.'
		},
		closeOnBackdrop: {
			control: 'boolean',
			description: 'Overrides the default backdrop dismissal behavior.'
		},
		width: {
			control: 'text',
			description: 'Custom dialog width using a CSS length value.',
			table: {
				category: 'Dimensions'
			}
		},
		maxWidth: {
			control: 'text',
			description: 'Maximum dialog width.',
			table: {
				category: 'Dimensions',
				defaultValue: { summary: '90vw' }
			}
		},
		maxHeight: {
			control: 'text',
			description: 'Maximum dialog height before content starts scrolling.',
			table: {
				category: 'Dimensions',
				defaultValue: { summary: '90dvh' }
			}
		},
		confirmLabel: {
			control: 'text',
			description: 'Overrides the default confirmation label.',
			table: {
				category: 'Actions'
			}
		},
		cancelLabel: {
			control: 'text',
			description: 'Overrides the cancellation label and enables the cancellation action.',
			table: {
				category: 'Actions'
			}
		},
		confirmColor: {
			control: 'select',
			options: Object.values(ButtonColorDefinition),
			description: 'Overrides the semantic color of the confirmation button.',
			table: {
				category: 'Actions',
				defaultValue: { summary: 'PRIMARY' }
			}
		},
		scenario: {
			table: {
				disable: true
			}
		}
	}
};

export default meta;

type Story = StoryObj<DialogHubStoryHostComponent>;

type DialogPlayContext = Parameters<NonNullable<Story['play']>>[0];

/**
 * Provides shared interaction helpers for dialog hub stories.
 */
class DialogStoryInteractions {
	/**
	 * Opens the dialog and resolves its overlay outside the Storybook canvas.
	 */
	public static async open({ canvas, canvasElement, userEvent }: DialogPlayContext): Promise<{
		dialog: HTMLElement;
		trigger: HTMLElement;
	}> {
		const trigger = await canvas.findByRole('button');
		const body = within(canvasElement.ownerDocument.body);

		await userEvent.click(trigger);

		const dialog = await body.findByRole('dialog');

		await expect(dialog).toBeVisible();

		return { dialog, trigger };
	}

	/**
	 * Returns the dialog footer.
	 */
	public static footer(dialog: HTMLElement): HTMLElement {
		const footer = dialog.querySelector('footer');

		if (!footer) {
			throw new Error('Missing dialog footer');
		}

		return footer;
	}

	/**
	 * Waits until the dialog has been removed from the document.
	 */
	public static async expectClosed(dialog: HTMLElement): Promise<void> {
		await waitFor(
			async () => {
				await expect(dialog).not.toBeInTheDocument();
			},
			{ timeout: 5000 }
		);
	}
}

export const Playground: Story = {};

export const Information: Story = {
	play: async (context) => {
		const { dialog, trigger } = await DialogStoryInteractions.open(context);

		await expect(dialog).toHaveAttribute('data-dialog-type', DialogType.INFO);
		await expect(dialog).toHaveAccessibleName();

		await context.userEvent.keyboard('{Escape}');

		await DialogStoryInteractions.expectClosed(dialog);

		await expect(trigger).toHaveFocus();
	}
};

export const Success: Story = {
	args: {
		type: DialogType.SUCCESS,
		title: 'Success',
		content: 'The changes have been saved successfully.'
	}
};

export const Warning: Story = {
	args: {
		type: DialogType.WARNING,
		title: 'Warning',
		content: 'There are unsaved changes.'
	}
};

export const ErrorDialog: Story = {
	name: 'Error',
	args: {
		type: DialogType.ERROR,
		title: 'Error',
		content: 'The changes could not be saved.'
	}
};

export const Confirmation: Story = {
	args: {
		type: DialogType.CONFIRM,
		title: 'Confirm action',
		content: 'Are you sure you want to continue?'
	},
	play: async ({ canvas, canvasElement, userEvent, globals, step }) => {
		const local = expectedText(globals);
		const body = within(canvasElement.ownerDocument.body);
		const trigger = await canvas.findByRole('button');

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

		const cancelButton = controls.getByRole('button', {
			name: local('Cancel', 'Abbrechen')
		});

		const confirmButton = controls.getByRole('button', {
			name: local('Confirm', 'Bestätigen')
		});

		await step('Move initial focus into the dialog', async () => {
			await waitFor(async () => {
				await expect(closeButton).toHaveFocus();
			});
		});

		await step('Navigate through the dialog actions', async () => {
			await userEvent.tab();
			await expect(cancelButton).toHaveFocus();

			await userEvent.tab();
			await expect(confirmButton).toHaveFocus();
		});

		await step('Keep keyboard focus inside the dialog', async () => {
			await userEvent.tab();

			await waitFor(async () => {
				await expect(closeButton).toHaveFocus();
			});

			await userEvent.tab({ shift: true });

			await waitFor(async () => {
				await expect(confirmButton).toHaveFocus();
			});
		});

		await step('Close the dialog and restore focus', async () => {
			await userEvent.keyboard('{Escape}');

			await DialogStoryInteractions.expectClosed(dialog);

			await expect(trigger).toHaveFocus();
		});
	}
};

export const DeleteConfirmation: Story = {
	args: {
		type: DialogType.CONFIRM,
		title: 'Delete item',
		content: 'Do you really want to delete this item?',
		confirmLabel: 'Delete',
		cancelLabel: 'Keep item',
		confirmColor: ButtonColorDefinition.DANGER
	}
};

export const Form: Story = {
	args: {
		scenario: 'form',
		type: DialogType.FORM,
		title: 'Project information'
	},
	play: async (context) => {
		const { canvas, userEvent, globals } = context;
		const local = expectedText(globals);
		const { dialog } = await DialogStoryInteractions.open(context);

		const field = within(dialog).getByRole('textbox');
		const save = await within(dialog).findByRole('button', {
			name: local('Save', 'Speichern')
		});

		await expect(save).toBeDisabled();

		await userEvent.type(field, '   ');
		await expect(save).toBeDisabled();

		await userEvent.clear(field);
		await userEvent.type(field, 'Application Platform');

		await expect(save).toBeEnabled();

		await userEvent.click(save);

		await DialogStoryInteractions.expectClosed(dialog);

		await expect(canvas.getByRole('status')).toHaveTextContent('Application Platform');
	}
};

export const AdditionalActions: Story = {
	args: {
		scenario: 'additional',
		type: DialogType.FORM,
		title: 'Project information'
	},
	play: async (context) => {
		const { userEvent } = context;
		const { dialog } = await DialogStoryInteractions.open(context);

		const field = within(dialog).getByRole('textbox');
		const footer = DialogStoryInteractions.footer(dialog);
		const [preview] = within(footer).getAllByRole('button');

		await expect(preview).toBeDisabled();

		await userEvent.type(field, 'Application Platform');

		await expect(preview).toBeEnabled();

		await userEvent.click(preview);

		await expect(dialog).toBeVisible();
		await expect(within(dialog).getByRole('status')).toHaveTextContent('Application Platform');

		await userEvent.keyboard('{Escape}');

		await DialogStoryInteractions.expectClosed(dialog);
	}
};

export const TemplateContent: Story = {
	args: {
		scenario: 'template',
		title: 'Project information'
	},
	play: async (context) => {
		const { dialog } = await DialogStoryInteractions.open(context);

		await expect(within(dialog).getByText('Application Platform')).toBeVisible();

		await context.userEvent.keyboard('{Escape}');

		await DialogStoryInteractions.expectClosed(dialog);
	}
};

export const LongContent: Story = {
	args: {
		scenario: 'long',
		title: 'Long content'
	},
	play: async (context) => {
		const { dialog } = await DialogStoryInteractions.open(context);
		const footer = DialogStoryInteractions.footer(dialog);
		const content = dialog.querySelector<HTMLElement>('.dialog-content');

		if (!content) {
			throw new Error('Missing dialog content');
		}

		await waitFor(async () => {
			await expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
		});

		const initialPosition = footer.getBoundingClientRect().top;

		content.scrollTop = content.scrollHeight;

		await expect(content.scrollTop).toBeGreaterThan(0);
		await expect(footer.getBoundingClientRect().top).toBeCloseTo(initialPosition);

		await context.userEvent.keyboard('{Escape}');

		await DialogStoryInteractions.expectClosed(dialog);
	}
};

export const StackedDialogs: Story = {
	args: {
		scenario: 'stacked',
		type: DialogType.FORM,
		title: 'Project information'
	},
	play: async (context) => {
		const { canvasElement, userEvent, step } = context;
		const { dialog: editor, trigger } = await DialogStoryInteractions.open(context);

		const field = within(editor).getByRole('textbox');
		const footer = DialogStoryInteractions.footer(editor);
		const [deleteButton] = within(footer).getAllByRole('button');
		const document = canvasElement.ownerDocument;

		await step('Enter form data', async () => {
			await userEvent.type(field, 'Application Platform');

			await expect(field).toHaveValue('Application Platform');
		});

		await step('Open a nested confirmation', async () => {
			await userEvent.click(deleteButton);

			await waitFor(async () => {
				await expect(editor.closest('[inert]')).not.toBeNull();
				await expect(editor).toBeInTheDocument();
				await expect(document.querySelectorAll('dialog[open]')).toHaveLength(2);
			});
		});

		await step('Dismiss only the confirmation', async () => {
			await userEvent.keyboard('{Escape}');

			await waitFor(async () => {
				await expect(editor.closest('[inert]')).toBeNull();
				await expect(deleteButton).toHaveFocus();
				await expect(document.querySelectorAll('dialog[open]')).toHaveLength(1);
			});

			await expect(field).toHaveValue('Application Platform');
		});

		await step('Close the editor and restore focus', async () => {
			await userEvent.keyboard('{Escape}');

			await DialogStoryInteractions.expectClosed(editor);

			await expect(trigger).toHaveFocus();
		});
	}
};

export const ControlledConfirmation: Story = {
	args: {
		scenario: 'controlled',
		type: DialogType.CONFIRM,
		title: 'Confirm action',
		content: 'Are you sure you want to continue?'
	},
	play: async (context) => {
		const { userEvent, globals } = context;
		const local = expectedText(globals);
		const { dialog, trigger } = await DialogStoryInteractions.open(context);

		const confirm = await within(dialog).findByRole('button', {
			name: local('Confirm', 'Bestätigen')
		});

		await userEvent.click(confirm);

		await waitFor(async () => {
			await expect(dialog).toHaveAttribute('aria-busy', 'true');
			await expect(dialog.querySelector('.dialog-confirm .fpa-spinner')).toBeVisible();
		});

		for (const button of within(dialog).getAllByRole('button')) {
			await expect(button).toBeDisabled();
		}

		await userEvent.keyboard('{Escape}');

		await expect(dialog).toBeInTheDocument();

		await DialogStoryInteractions.expectClosed(dialog);

		await expect(trigger).toHaveFocus();
	}
};
