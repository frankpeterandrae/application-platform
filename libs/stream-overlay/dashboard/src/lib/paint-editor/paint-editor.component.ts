/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Paint, PaintBrandDefinition, PaintColorGroup, paintColorGroups, PaintId } from '@application-platform/paint';
import {
	ButtonColorDefinition,
	ButtonComponent,
	DialogComponent,
	DialogService,
	DialogType,
	IconDefinition,
	InputComponent,
	NotificationService,
	SelectComponent
} from '@application-platform/shared/ui-theme';
import { PaintSwatchComponent, Scopes } from '@application-platform/shared-ui';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import { finalize } from 'rxjs';

import { DashboardContainerComponent } from '../dashboard-container/dashboard-container.component';
import { i18nTextModules } from '../i18n/i18n';

type ColorGroupFilter = PaintColorGroup | 'unassigned' | undefined;

/**
 * Provides the editor for creating, updating and deleting paints.
 *
 * The component loads the available paint brands and paints from PaintApiService,
 * manages the paint form and provides filtering by brand, color group and search
 * term.
 */
@Component({
	selector: 'stream-dashboard-paint-editor',
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [
		FastSvgComponent,
		FormsModule,
		ReactiveFormsModule,
		ButtonComponent,
		InputComponent,
		DashboardContainerComponent,
		SelectComponent,
		PaintSwatchComponent
	],
	templateUrl: './paint-editor.component.html',
	styleUrl: './paint-editor.component.scss'
})
export class PaintEditorComponent {
	protected readonly newPaintLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.NewPaint);
	protected readonly brandLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Brand);
	protected readonly colorGroupLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.ColorGroup);
	protected readonly colorGroupsLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.ColorGroups);
	protected readonly skuLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Sku);
	protected readonly nameLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Name);
	protected readonly barcodeLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Barcode);
	protected readonly deleteLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Delete);
	protected readonly cancelLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Cancel);
	protected readonly saveLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Save);
	protected readonly unassignedLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Unassigned);
	protected readonly deleteTitleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.DeleteTitle);
	protected readonly titleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Title);
	protected readonly searchLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Search);
	protected readonly noColorGroupLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.NoColorGroup);
	protected readonly rangeLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Range);
	protected readonly categoryLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Category);
	protected readonly mainColorLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.MainColor);
	protected readonly secondaryColorLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.SecondaryColor);
	protected readonly matchColorLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.MatchColor);
	protected readonly matchColorHintLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.MatchColorHint);
	protected readonly exportLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.Export);

	private readonly savedLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.Saved);
	private readonly saveFailedLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.SaveFailed);
	private readonly deletedLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.Deleted);
	private readonly deleteFailedLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.DeleteFailed);
	private readonly exportPendingLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.ExportPending);
	private readonly exportSuccessLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.ExportSuccess);
	private readonly exportFailedLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.ExportFailed);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;

	private readonly paintApiService = inject(PaintApiService);
	private readonly formBuilder = inject(FormBuilder);
	private readonly dialogService = inject(DialogService);
	private readonly notificationService = inject(NotificationService);

	protected readonly paints = signal<Paint[]>([]);

	protected readonly brands = signal<PaintBrandDefinition[]>([]);

	protected readonly selectedPaint = signal<Paint | undefined>(undefined);

	protected readonly searchTerm = signal('');

	protected readonly selectedBrand = signal<string | undefined>(undefined);
	protected readonly selectedColorGroup = signal<ColorGroupFilter>(undefined);

	private readonly deleteConfirmationLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.DeleteConfirmation,
		computed(() => ({ name: this.selectedPaint()?.name }))
	);
	protected readonly isNew = computed(() => this.selectedPaint() === undefined);

	protected readonly isExporting = signal(false);

	protected readonly filteredPaints = computed(() => {
		const search = this.searchTerm().trim().toLowerCase();

		const brand = this.selectedBrand();

		const colorGroup = this.selectedColorGroup();

		return this.paints().filter((paint) => {
			const matchesBrand = !brand || paint.brand === brand;

			const matchesSearch = !search || paint.name.toLowerCase().includes(search) || paint.sku.toLowerCase().includes(search);

			const matchesColorGroup =
				!colorGroup || (colorGroup === 'unassigned' ? paint.colorGroups.length === 0 : paint.colorGroups.includes(colorGroup));

			return matchesBrand && matchesSearch && matchesColorGroup;
		});
	});

	protected readonly brandOptions = computed(() =>
		this.brands().map(({ id, label }) => ({
			value: id,
			label
		}))
	);

	protected readonly colorGroupFilterOptions = computed(() => [
		{
			value: 'unassigned' as const,
			label: this.unassignedLabel()
		},
		...paintColorGroups.map(({ id, label }) => ({
			value: id,
			label
		}))
	]);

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
		this.loadData();
	}

	/**
	 * Exports the paint data saved on the server.
	 *
	 * Displays a persistent notification while the export is running
	 * and replaces it with a success or error notification afterwards.
	 */
	protected exportPaints(): void {
		if (this.isExporting()) {
			return;
		}

		this.isExporting.set(true);

		const notificationId = this.notificationService.info(this.exportPendingLabel(), { durationMs: null });

		this.paintApiService
			.exportPaints()
			.pipe(
				finalize(() => {
					this.notificationService.dismiss(notificationId);
					this.isExporting.set(false);
				})
			)
			.subscribe({
				next: () => {
					this.notificationService.success(this.exportSuccessLabel());
				},
				error: () => {
					this.notificationService.error(this.exportFailedLabel());
				}
			});
	}

	/**
	 * Resets the editor for creating a new paint.
	 */
	protected createPaint(): void {
		this.selectedPaint.set(undefined);

		this.paintForm.reset({
			brand: '',
			sku: '',
			name: '',
			range: '',
			category: '',
			mainColor: '#000000',
			secondaryColor: '',
			matchColor: '',
			barcode: '',
			colorGroups: []
		});

		this.paintForm.controls.brand.enable();
		this.paintForm.controls.sku.enable();
	}

	/**
	 * Loads an existing paint into the editor.
	 *
	 * @param paint The paint to edit.
	 */
	protected editPaint(paint: Paint): void {
		this.selectedPaint.set(paint);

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

		/*
		 * The brand and SKU together form the ID.
		 * Therefore, do not change them when editing.
		 */
		this.paintForm.controls.brand.disable();
		this.paintForm.controls.sku.disable();
	}

	/**
	 * Creates or updates the paint represented by the current form.
	 */
	protected save(): void {
		if (this.paintForm.invalid) {
			this.paintForm.markAllAsTouched();
			return;
		}

		const value = this.paintForm.getRawValue();

		const selectedPaint = this.selectedPaint();

		if (selectedPaint) {
			const paint = this.createPaintFromForm(selectedPaint.id);

			this.paintApiService.updatePaint(paint).subscribe({
				next: () => {
					this.loadPaints();
					this.selectedPaint.set(paint);
					this.notificationService.success(this.savedLabel());
				},
				error: () => {
					this.notificationService.error(this.saveFailedLabel());
				}
			});

			return;
		}

		const id = `${value.brand}:${value.sku}` as PaintId;

		const paint = this.createPaintFromForm(id);

		this.paintApiService.createPaint(paint).subscribe({
			next: () => {
				this.loadPaints();
				this.editPaint(paint);
				this.notificationService.success(this.savedLabel());
			},
			error: () => {
				this.notificationService.error(this.saveFailedLabel());
			}
		});
	}

	/**
	 * Deletes the currently selected paint.
	 */
	protected deletePaint(): void {
		const paint = this.selectedPaint();

		if (!paint) {
			return;
		}

		this.dialogService.open(DialogComponent, {
			componentData: paint,
			settings: {
				title: this.deleteTitleLabel(),
				type: DialogType.CONFIRM,
				content: this.deleteConfirmationLabel(),
				acceptText: this.deleteLabel(),
				declineText: this.cancelLabel(),
				onAccept: () => this.confirmDeletePaint(paint)
			}
		});
	}

	private confirmDeletePaint(paint: Paint): void {
		this.paintApiService.deletePaint(paint.id).subscribe({
			next: () => {
				this.createPaint();
				this.loadPaints();
				this.notificationService.success(this.deletedLabel());
			},
			error: () => {
				this.notificationService.error(this.deleteFailedLabel());
			}
		});
	}

	private createPaintFromForm(id: PaintId): Paint {
		const value = this.paintForm.getRawValue();

		const matchColor = value.matchColor
			.split(/\r?\n/)
			.map((name) => name.trim())
			.filter(Boolean);

		return {
			id,
			brand: value.brand as string,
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

	private loadData(): void {
		this.paintApiService.getBrands().subscribe((brands) => this.brands.set(brands));

		this.loadPaints();
	}

	private loadPaints(): void {
		this.paintApiService.getPaints().subscribe((paints) => {
			paints.sort((a, b) => a.sku.localeCompare(b.sku));
			return this.paints.set(paints);
		});
	}

	protected readonly IconDefinition = IconDefinition;
	protected readonly paintColorGroups = paintColorGroups;
}
