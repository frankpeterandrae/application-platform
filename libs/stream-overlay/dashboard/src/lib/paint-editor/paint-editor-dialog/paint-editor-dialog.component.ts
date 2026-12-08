/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { A11yModule } from '@angular/cdk/a11y';
import { OverlayRef } from '@angular/cdk/overlay';
import { Component, computed, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { type Paint, type PaintColorGroup, paintColorGroups, type PaintId } from '@application-platform/paint';
import {
	ButtonColorDefinition,
	ButtonComponent,
	DIALOG_DATA,
	DialogComponent,
	type DialogConfigModel,
	DialogService,
	DialogType,
	InputComponent,
	NotificationService,
	SelectComponent
} from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { finalize, take } from 'rxjs';

import { i18nTextModules } from '../../i18n/i18n';
import { NfcTagEditorComponent } from '../nfc-tag-editor/nfc-tag-editor.component';

import type { PaintEditorDialogData } from './paint-editor-dialog-data.model';

const labels = i18nTextModules['stream-overlay-dashboard'].PaintEditorDialog.lbl;

const messages = i18nTextModules['stream-overlay-dashboard'].PaintEditorDialog.msg;

/**
 * Creates, updates and deletes paints inside a dialog.
 */
@Component({
	selector: 'stream-dashboard-paint-editor-dialog',
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [A11yModule, ReactiveFormsModule, ButtonComponent, InputComponent, SelectComponent, NfcTagEditorComponent],
	host: {
		'(keydown.escape)': 'close()',
		class: 'fpa-flex fpa-flex-column fpa-width-100'
	},
	templateUrl: './paint-editor-dialog.component.html'
})
export class PaintEditorDialogComponent {
	private readonly overlayRef = inject(OverlayRef);
	private readonly destroyRef = inject(DestroyRef);
	private readonly formBuilder = inject(FormBuilder);
	private readonly dialogService = inject(DialogService);
	private readonly paintApiService = inject(PaintApiService);
	private readonly notificationService = inject(NotificationService);

	protected readonly config = inject<DialogConfigModel<PaintEditorDialogData>>(DIALOG_DATA);

	protected readonly data = this.config.componentData!;

	protected readonly ButtonColorDefinition = ButtonColorDefinition;

	protected readonly paintColorGroups = paintColorGroups;

	protected readonly brandLabel = translateSignal(labels.Brand);
	protected readonly skuLabel = translateSignal(labels.Sku);
	protected readonly nameLabel = translateSignal(labels.Name);
	protected readonly rangeLabel = translateSignal(labels.Range);
	protected readonly categoryLabel = translateSignal(labels.Category);

	protected readonly colorGroupsLabel = translateSignal(labels.ColorGroups);

	protected readonly mainColorLabel = translateSignal(labels.MainColor);

	protected readonly secondaryColorLabel = translateSignal(labels.SecondaryColor);

	protected readonly matchColorLabel = translateSignal(labels.MatchColor);

	protected readonly matchColorHintLabel = translateSignal(labels.MatchColorHint);

	protected readonly barcodeLabel = translateSignal(labels.Barcode);

	protected readonly saveLabel = translateSignal(labels.Save);

	protected readonly cancelLabel = translateSignal(labels.Cancel);

	protected readonly deleteLabel = translateSignal(labels.Delete);

	private readonly deleteTitleLabel = translateSignal(labels.DeleteTitle);

	private readonly savedLabel = translateSignal(messages.Saved);

	private readonly saveFailedLabel = translateSignal(messages.SaveFailed);

	private readonly deletedLabel = translateSignal(messages.Deleted);

	private readonly deleteFailedLabel = translateSignal(messages.DeleteFailed);

	private readonly deleteConfirmationLabel = translateSignal(messages.DeleteConfirmation, { name: this.data.paint?.name });

	protected readonly isNew = this.data.paint === undefined;

	protected readonly saving = signal(false);

	protected readonly confirmingDelete = signal(false);

	private readonly nfcEditor = viewChild(NfcTagEditorComponent);

	protected readonly busy = computed(() => this.saving() || this.confirmingDelete() || (this.nfcEditor()?.busy() ?? false));

	protected readonly brandOptions = this.data.brands.map(({ id, label }) => ({
		value: id,
		label
	}));

	private confirmationDialog: OverlayRef | undefined;

	protected readonly paintForm = this.formBuilder.nonNullable.group({
		brand: ['', Validators.required],
		sku: ['', Validators.required],
		name: ['', Validators.required],
		range: [''],
		category: [''],
		mainColor: ['#000000', [Validators.required, Validators.pattern(/^#[0-9a-fA-F]{6}$/)]],
		secondaryColor: ['', Validators.pattern(/^$|^#[0-9a-fA-F]{6}$/)],
		matchColor: [''],
		barcode: [''],
		colorGroups: this.formBuilder.nonNullable.control<PaintColorGroup[]>([], Validators.required)
	});

	constructor() {
		const paint = this.data.paint;

		if (paint) {
			this.initializeForm(paint);
		}

		this.destroyRef.onDestroy(() => {
			this.confirmationDialog?.dispose();
		});
	}

	protected save(): void {
		if (this.busy()) {
			return;
		}

		if (this.paintForm.invalid) {
			this.paintForm.markAllAsTouched();
			return;
		}

		const value = this.paintForm.getRawValue();

		const id = this.data.paint?.id ?? (`${value.brand}:${value.sku}` as PaintId);

		const paint = this.createPaintFromForm(id);

		this.saving.set(true);

		const request = this.isNew ? this.paintApiService.createPaint(paint) : this.paintApiService.updatePaint(paint);

		request
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => {
					this.saving.set(false);
				})
			)
			.subscribe({
				next: () => {
					this.notificationService.success(this.savedLabel());

					this.data.onChanged();
					this.overlayRef.dispose();
				},
				error: () => {
					this.notificationService.error(this.saveFailedLabel());
				}
			});
	}

	protected deletePaint(): void {
		const paint = this.data.paint;

		if (!paint || this.busy()) {
			return;
		}

		this.confirmingDelete.set(true);

		const dialogRef = this.dialogService.open(DialogComponent, {
			componentData: paint,
			settings: {
				title: this.deleteTitleLabel(),
				type: DialogType.CONFIRM,
				content: this.deleteConfirmationLabel(),
				acceptText: this.deleteLabel(),
				declineText: this.cancelLabel(),
				onAccept: () => {
					this.confirmDeletePaint(paint);
				}
			}
		});

		this.confirmationDialog = dialogRef;

		dialogRef
			.detachments()
			.pipe(take(1), takeUntilDestroyed(this.destroyRef))
			.subscribe(() => {
				this.confirmationDialog = undefined;
				this.confirmingDelete.set(false);
			});
	}

	protected close(): void {
		if (!this.busy()) {
			this.overlayRef.dispose();
		}
	}

	private confirmDeletePaint(paint: Paint): void {
		if (this.saving()) {
			return;
		}

		this.saving.set(true);

		this.paintApiService
			.deletePaint(paint.id)
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				finalize(() => {
					this.saving.set(false);
				})
			)
			.subscribe({
				next: () => {
					this.notificationService.success(this.deletedLabel());

					this.data.onChanged();
					this.overlayRef.dispose();
				},
				error: () => {
					this.notificationService.error(this.deleteFailedLabel());
				}
			});
	}

	private initializeForm(paint: Paint): void {
		this.paintForm.reset({
			brand: paint.brand,
			sku: paint.sku,
			name: paint.name,
			range: paint.range ?? '',
			category: paint.category ?? '',
			mainColor: paint.mainColor,
			secondaryColor: paint.secondaryColor ?? '',
			matchColor: paint.matchColor?.join('\n') ?? '',
			barcode: paint.barcode ?? '',
			colorGroups: [...paint.colorGroups]
		});

		this.paintForm.controls.brand.disable();
		this.paintForm.controls.sku.disable();
	}

	private createPaintFromForm(id: PaintId): Paint {
		const value = this.paintForm.getRawValue();

		const matchColor = value.matchColor
			.split(/\r?\n/)
			.map((name) => name.trim())
			.filter(Boolean);

		return {
			id,
			brand: value.brand,
			sku: value.sku,
			name: value.name,
			mainColor: value.mainColor as `#${string}`,
			...(value.range && {
				range: value.range
			}),
			...(value.category && {
				category: value.category
			}),
			...(value.secondaryColor && {
				secondaryColor: value.secondaryColor as `#${string}`
			}),
			...(matchColor.length > 0 && {
				matchColor
			}),
			...(value.barcode && {
				barcode: value.barcode
			}),
			colorGroups: value.colorGroups
		};
	}
}
