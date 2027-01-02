/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, DestroyRef, inject, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Scopes } from '@application-platform/shared-angular';
import { Paint, PaintBrandDefinition, PaintColorGroup, paintColorGroups, PaintId } from '@application-platform/shared-paint';
import {
	ButtonColorDefinition,
	ButtonComponent,
	DialogAction,
	DialogConfirmStrategy,
	DialogHubService,
	type DialogRef,
	DialogType,
	IconDefinition,
	InputComponent,
	NotificationService,
	PaintSwatchComponent,
	SelectComponent
} from '@application-platform/shared-ui-theme';
import { NfcTagService } from '@application-platform/stream-suite-data-access';
import { PaintApiService } from '@application-platform/stream-suite-paint-api';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import { catchError, defer, finalize, map, type Observable, of } from 'rxjs';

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
	private readonly label = i18nTextModules['stream-suite-dashboard'].PaintEditor.lbl;
	private readonly messages = i18nTextModules['stream-suite-dashboard'].PaintEditor.msg;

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
	protected readonly nfcTagsLoadingLabel = translateSignal(this.messages.NfcTagsLoading);
	protected readonly nfcTagsLoadFailedLabel = translateSignal(this.messages.NfcTagsLoadFailed);
	protected readonly retryLabel = translateSignal(this.label.Retry);

	private readonly saveLabel = translateSignal(this.label.Save);
	private readonly cancelLabel = translateSignal(this.label.Cancel);
	private readonly deleteLabel = translateSignal(this.label.Delete);
	private readonly deleteTitleLabel = translateSignal(this.label.DeleteTitle);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;

	private readonly paintApiService = inject(PaintApiService);
	private readonly dialogHub = inject(DialogHubService);
	private readonly injector = inject(Injector);
	private readonly notificationService = inject(NotificationService);
	private readonly nfcTagService = inject(NfcTagService);

	private readonly destroyRef = inject(DestroyRef);

	private readonly editorDialog = signal<DialogRef<Paint> | undefined>(undefined);

	private readonly deleteDialog = signal<DialogRef<void> | undefined>(undefined);

	private readonly confirmingDelete = computed(() => this.deleteDialog() !== undefined);

	private readonly deleteDisabled = computed(() => !this.editorDialog()?.canDismiss || this.confirmingDelete());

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
			this.deleteDialog()?.close();
			this.editorDialog()?.close();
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
		if (this.editorDialog()) {
			return;
		}

		const ref = this.dialogHub.open<PaintEditorDialogData, Paint>({
			type: DialogType.FORM,
			title: paint?.name ?? this.newPaintLabel,
			content: PaintEditorDialogComponent,
			data: {
				paint,
				brands: this.brands(),
				paints: this.paints(),
				confirmingDelete: this.confirmingDelete
			},
			width: '100rem',
			closeOnBackdrop: false,
			showCloseButton: false,
			actions: {
				confirm: {
					label: this.saveLabel
				},
				cancel: {
					label: this.cancelLabel
				},
				additional: paint
					? [
							{
								id: 'delete',
								label: this.deleteLabel,
								color: ButtonColorDefinition.DANGER,
								disabled: this.deleteDisabled,
								callback: (): void => this.openDeleteConfirmation(paint)
							}
						]
					: [],
				onConfirm: (result) => this.savePaint(result, !paint)
			}
		});

		this.editorDialog.set(ref);

		ref.closed.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
			this.deleteDialog()?.close();
			this.editorDialog.set(undefined);
		});
	}

	private savePaint(paint: Paint, isNew: boolean): Observable<boolean> {
		return this.processMutation(
			() => (isNew ? this.paintApiService.createPaint(paint) : this.paintApiService.updatePaint(paint)),
			this.messages.Saved,
			this.messages.SaveFailed
		);
	}

	private openDeleteConfirmation(paint: Paint): void {
		const editor = this.editorDialog();

		if (!editor || this.deleteDisabled()) {
			return;
		}

		const injector = Injector.create({
			parent: this.injector,
			providers: []
		});

		try {
			const ref = this.dialogHub.open({
				type: DialogType.CONFIRM,
				title: this.deleteTitleLabel,
				content: translateSignal(this.messages.DeleteConfirmation, { name: paint.name }, undefined, injector),
				confirmStrategy: DialogConfirmStrategy.CONTROLLED,
				actions: {
					confirm: {
						label: this.deleteLabel,
						color: ButtonColorDefinition.DANGER
					},
					cancel: {
						label: this.cancelLabel
					},
					onConfirm: () => this.deletePaint(paint)
				}
			});

			this.deleteDialog.set(ref);

			ref.closed
				.pipe(
					takeUntilDestroyed(this.destroyRef),
					finalize(() => {
						this.deleteDialog.set(undefined);
						injector.destroy();
					})
				)
				.subscribe((result) => {
					if (result.action === DialogAction.CONFIRM) {
						editor.close();
					}
				});
		} catch (error) {
			injector.destroy();
			throw error;
		}
	}

	private deletePaint(paint: Paint): Observable<boolean> {
		return this.processMutation(() => this.paintApiService.deletePaint(paint.id), this.messages.Deleted, this.messages.DeleteFailed);
	}

	private processMutation(request: () => Observable<unknown>, successKey: string, errorKey: string): Observable<boolean> {
		return defer(request).pipe(
			map(() => {
				this.notificationService.success({
					key: successKey,
					scope: Scopes.STREAM_DASHBOARD
				});

				this.loadPaints();

				return true;
			}),
			catchError(() => {
				this.notificationService.error({
					key: errorKey,
					scope: Scopes.STREAM_DASHBOARD
				});

				return of(false);
			})
		);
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
