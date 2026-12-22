/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { OverlayRef } from '@angular/cdk/overlay';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Scopes } from '@application-platform/shared-angular';
import { Paint, PaintBrandDefinition, PaintColorGroup, paintColorGroups, PaintId } from '@application-platform/shared-paint';
import {
	ButtonColorDefinition,
	ButtonComponent,
	DialogService,
	DialogType,
	IconDefinition,
	InputComponent,
	NotificationService,
	PaintSwatchComponent,
	SelectComponent
} from '@application-platform/shared-ui-theme';
import { NfcTagService } from '@application-platform/stream-overlay-data-access';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import { finalize, take } from 'rxjs';

import { DashboardContainerComponent } from '../dashboard-container/dashboard-container.component';
import { i18nTextModules } from '../i18n/i18n';

import type { PaintEditorDialogData } from './paint-editor-dialog/paint-editor-dialog-data.model';
import { PaintEditorDialogComponent } from './paint-editor-dialog/paint-editor-dialog.component';

type ColorGroupFilter = PaintColorGroup | 'unassigned' | undefined;
type NfcFilter = 'all' | 'nfc' | 'no-nfc';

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
	private readonly label = i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl;
	private readonly messages = i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg;

	protected readonly IconDefinition = IconDefinition;

	protected readonly newPaintLabel = translateSignal(this.label.NewPaint);
	protected readonly brandLabel = translateSignal(this.label.Brand);
	protected readonly colorGroupLabel = translateSignal(this.label.ColorGroup);
	protected readonly unassignedLabel = translateSignal(this.label.Unassigned);
	protected readonly titleLabel = translateSignal(this.label.Title);
	protected readonly searchLabel = translateSignal(this.label.Search);
	protected readonly noColorGroupLabel = translateSignal(this.label.NoColorGroup);
	protected readonly exportLabel = translateSignal(this.label.Export);

	protected readonly nfcFilterLabel = translateSignal(this.label.NfcFilter);
	protected readonly nfcFilterAllLabel = translateSignal(this.label.NfcFilterAll);
	protected readonly nfcFilterAssignedLabel = translateSignal(this.label.NfcFilterAssigned);
	protected readonly nfcFilterUnassignedLabel = translateSignal(this.label.NfcFilterUnassigned);
	protected readonly nfcAssignedLabel = translateSignal(this.label.NfcAssigned);
	protected readonly nfcTagsLoadingLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.NfcTagsLoading);
	protected readonly nfcTagsLoadFailedLabel = translateSignal(
		i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg.NfcTagsLoadFailed
	);
	protected readonly retryLabel = translateSignal(this.label.Retry);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;

	private readonly paintApiService = inject(PaintApiService);
	private readonly dialogService = inject(DialogService);
	private readonly notificationService = inject(NotificationService);
	private readonly nfcTagService = inject(NfcTagService);

	private readonly destroyRef = inject(DestroyRef);

	private editorDialog: OverlayRef | undefined;

	protected readonly paints = signal<Paint[]>([]);

	protected readonly brands = signal<PaintBrandDefinition[]>([]);

	protected readonly searchTerm = signal('');

	protected readonly selectedBrand = signal<string | undefined>(undefined);
	protected readonly selectedColorGroup = signal<ColorGroupFilter>(undefined);

	protected readonly isExporting = signal(false);

	protected readonly filteredPaints = computed(() => {
		const search = this.searchTerm().trim().toLowerCase();
		const brand = this.selectedBrand();
		const colorGroup = this.selectedColorGroup();
		const nfcFilter = this.selectedNfcFilter();

		return this.paints().filter((paint) => {
			const matchesBrand = !brand || paint.brand === brand;

			const matchesSearch = !search || paint.name.toLowerCase().includes(search) || paint.sku.toLowerCase().includes(search);

			const matchesColorGroup =
				!colorGroup || (colorGroup === 'unassigned' ? paint.colorGroups.length === 0 : paint.colorGroups.includes(colorGroup));

			const matchesNfc = this.matchesNfcFilter(paint.id, nfcFilter);

			return matchesBrand && matchesSearch && matchesColorGroup && matchesNfc;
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

	protected readonly selectedNfcFilter = signal<NfcFilter>('all');

	protected readonly nfcTagsAvailable = this.nfcTagService.available;
	protected readonly nfcTagsLoading = this.nfcTagService.loading;
	protected readonly nfcTagsError = this.nfcTagService.error;

	protected readonly nfcFilterOptions = computed(() => [
		{
			value: 'all' as const,
			label: this.nfcFilterAllLabel()
		},
		{
			value: 'nfc' as const,
			label: this.nfcFilterAssignedLabel()
		},
		{
			value: 'no-nfc' as const,
			label: this.nfcFilterUnassignedLabel()
		}
	]);

	constructor() {
		this.destroyRef.onDestroy(() => {
			this.editorDialog?.dispose();
		});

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

		const notificationId = this.notificationService.info(
			{
				key: this.messages.ExportPending,
				scope: Scopes.STREAM_DASHBOARD
			},
			{
				durationMs: null
			}
		);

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
					this.notificationService.success({
						key: this.messages.ExportSuccess,
						scope: Scopes.STREAM_DASHBOARD
					});
				},
				error: () => {
					this.notificationService.error({
						key: this.messages.ExportFailed,
						scope: Scopes.STREAM_DASHBOARD
					});
				}
			});
	}

	/**
	 * Opens the dialog for creating a new paint.
	 */
	protected createPaint(): void {
		this.openEditor();
	}

	/**
	 * Opens the dialog for editing an existing paint.
	 *
	 * @param paint The paint to edit.
	 */
	protected editPaint(paint: Paint): void {
		this.openEditor(paint);
	}

	private openEditor(paint?: Paint): void {
		if (this.editorDialog) {
			return;
		}

		const dialogRef = this.dialogService.open<PaintEditorDialogComponent, PaintEditorDialogData>(PaintEditorDialogComponent, {
			componentData: {
				paint,
				brands: this.brands(),
				paints: this.paints(),
				onChanged: () => this.loadPaints()
			},
			settings: {
				title: paint?.name ?? this.newPaintLabel(),
				type: DialogType.INFO,
				width: '100rem',
				maxWidth: '90vw',
				maxHeight: '90dvh',
				closeOnBackdrop: false
			}
		});

		this.editorDialog = dialogRef;

		dialogRef
			.detachments()
			.pipe(take(1), takeUntilDestroyed(this.destroyRef))
			.subscribe(() => {
				this.editorDialog = undefined;
			});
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

	private matchesNfcFilter(paintId: PaintId, filter: NfcFilter): boolean {
		if (filter === 'all') {
			return true;
		}

		const hasTags = this.nfcTagService.hasTags(paintId);

		if (hasTags === undefined) {
			return false;
		}

		return filter === 'nfc' ? hasTags : !hasTags;
	}

	/**
	 * Determines whether the paint has an NFC tag association.
	 *
	 * @param paintId The paint ID.
	 * @returns Whether an NFC tag is assigned.
	 */
	protected hasNfcTags(paintId: PaintId): boolean {
		return this.nfcTagService.hasTags(paintId) === true;
	}

	/**
	 * Reloads the NFC tag associations.
	 */
	protected refreshNfcTags(): void {
		this.nfcTagService.refresh();
	}
}
