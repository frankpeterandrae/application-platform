/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Scopes } from '@application-platform/shared-angular';
import { type Paint, type PaintColorGroup, paintColorGroups, type PaintId } from '@application-platform/shared-paint';
import { DIALOG_HUB_DATA, DialogRef, InputComponent, SelectComponent } from '@application-platform/shared-ui-theme';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../../i18n/i18n';
import { NfcTagEditorComponent } from '../nfc-tag-editor/nfc-tag-editor.component';

import type { PaintEditorDialogData } from './paint-editor-dialog-data.model';

const labels = i18nTextModules['stream-suite-dashboard'].PaintEditorDialog.lbl;

/**
 * Creates, updates and deletes paints inside a dialog.
 */
/**
 * Provides the paint editor form and its validated result.
 */
@Component({
	selector: 'stream-dashboard-paint-editor-dialog',
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [ReactiveFormsModule, InputComponent, SelectComponent, NfcTagEditorComponent],
	host: {
		class: 'fpa-block fpa-width-100'
	},
	templateUrl: './paint-editor-dialog.component.html'
})
export class PaintEditorDialogComponent {
	private readonly formBuilder = inject(FormBuilder);
	private readonly dialogRef = inject<DialogRef<Paint>>(DialogRef);

	protected readonly data = inject<PaintEditorDialogData>(DIALOG_HUB_DATA);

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

	protected readonly gridRowLabel = translateSignal(labels.Row);

	protected readonly gridColumnLabel = translateSignal(labels.Column);

	protected readonly brandOptions = this.data.brands.map(({ id, label }) => ({
		value: id,
		label
	}));

	private readonly nfcEditor = viewChild(NfcTagEditorComponent);

	protected readonly nfcDisabled = computed(() => this.dialogRef.busy() || this.data.confirmingDelete());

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
		colorGroups: this.formBuilder.nonNullable.control<PaintColorGroup[]>([], Validators.required),
		gridRow: this.formBuilder.control<number | null>(null, Validators.min(1)),
		gridColumn: this.formBuilder.control<number | null>(null, Validators.min(1))
	});

	private readonly formStatus = toSignal(this.paintForm.statusChanges, {
		initialValue: this.paintForm.status
	});

	constructor() {
		const paint = this.data.paint;

		if (paint) {
			this.initializeForm(paint);
		}

		this.dialogRef.setResultProvider(() => this.createResult());

		this.dialogRef.setConfirmGuard(() => this.formStatus() === 'VALID' && !this.data.confirmingDelete() && !this.nfcEditor()?.busy());

		this.dialogRef.setDismissGuard(() => !this.nfcEditor()?.busy());
	}

	/**
	 * Requests confirmation through the dialog hub.
	 */
	protected confirm(): void {
		if (this.paintForm.invalid) {
			this.paintForm.markAllAsTouched();
			return;
		}

		this.dialogRef.confirm();
	}

	private createResult(): Paint {
		const value = this.paintForm.getRawValue();

		const id = this.data.paint?.id ?? (`${value.brand}:${value.sku}` as PaintId);

		return this.createPaintFromForm(id);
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
			colorGroups: [...paint.colorGroups],
			gridColumn: paint.column,
			gridRow: paint.row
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
			colorGroups: value.colorGroups,
			...(value.gridRow && {
				row: value.gridRow
			}),
			...(value.gridColumn && {
				column: value.gridColumn
			})
		};
	}
}
