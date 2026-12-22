/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Scopes } from '@application-platform/shared-angular';
import type { Paint, PaintId } from '@application-platform/shared-paint';
import { type DialogConfigModel, DialogService, NotificationService } from '@application-platform/shared-ui-theme';
import { NfcTagService } from '@application-platform/stream-overlay-data-access';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { of, Subject, throwError } from 'rxjs';
import { assert, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';
import { i18nTextModules } from '../i18n/i18n';

import type { PaintEditorDialogData } from './paint-editor-dialog/paint-editor-dialog-data.model';
import { PaintEditorDialogComponent } from './paint-editor-dialog/paint-editor-dialog.component';
import { PaintEditorComponent } from './paint-editor.component';

describe('PaintEditorComponent', () => {
	let fixture: ComponentFixture<PaintEditorComponent>;
	let editor: HTMLElement;
	const messages = i18nTextModules['stream-overlay-dashboard'].PaintEditor.msg;

	const paint: Paint = {
		id: 'two-thin-coats:21-03',
		brand: 'two-thin-coats',
		sku: '21-03',
		name: 'Berserker Red',
		mainColor: '#991115',
		matchColor: ['Word Bearers Red (GW)'],
		colorGroups: ['red']
	};

	const paintApiService = {
		getBrands: vi.fn(() => of([])),
		getPaints: vi.fn(() => of([paint])),
		exportPaints: vi.fn()
	};

	const notificationService = {
		info: vi.fn(() => 'export-notification'),
		success: vi.fn(),
		warning: vi.fn(),
		error: vi.fn(),
		dismiss: vi.fn()
	};

	const dialogRef = {
		dispose: vi.fn(),
		detachments: vi.fn(() => new Subject<void>())
	};

	const dialogService = {
		open: vi.fn((_component: unknown, _config: DialogConfigModel<PaintEditorDialogData>) => dialogRef)
	};

	const secondPaint: Paint = {
		...paint,
		id: 'two-thin-coats:21-04',
		sku: '21-04',
		name: 'Test Paint'
	};

	const nfcAvailable = signal(true);
	const nfcLoading = signal(false);
	const nfcError = signal<string | null>(null);

	const assignedPaintIds = signal<ReadonlySet<PaintId>>(new Set<PaintId>());

	const nfcTagService = {
		available: nfcAvailable.asReadonly(),
		loading: nfcLoading.asReadonly(),
		error: nfcError.asReadonly(),

		hasTags: (paintId: PaintId): boolean | undefined => {
			return nfcAvailable() ? assignedPaintIds().has(paintId) : undefined;
		},

		refresh: vi.fn()
	};

	beforeEach(async () => {
		vi.clearAllMocks();
		nfcAvailable.set(true);
		nfcLoading.set(false);
		nfcError.set(null);

		assignedPaintIds.set(new Set<PaintId>([paint.id]));

		paintApiService.getPaints.mockReturnValue(of([paint, secondPaint]));

		await setupTestingModule({
			imports: [PaintEditorComponent],
			providers: [
				{
					provide: PaintApiService,
					useValue: paintApiService
				},
				{
					provide: NotificationService,
					useValue: notificationService
				},
				{
					provide: DialogService,
					useValue: dialogService
				},
				{
					provide: ActivatedRoute,
					useValue: {}
				},
				{
					provide: NfcTagService,
					useValue: nfcTagService
				}
			]
		});

		fixture = TestBed.createComponent(PaintEditorComponent);
		editor = fixture.nativeElement as HTMLElement;

		fixture.detectChanges();
	});

	/**
	 * Returns a button with the specified text.
	 *
	 * @param text - Visible button text.
	 * @returns The matching button.
	 */
	function getButton(text: string): HTMLButtonElement {
		const button = Array.from(editor.querySelectorAll('button')).find((element) => element.textContent?.trim() === text);

		assert(button);

		return button;
	}

	/**
	 * Selects the existing paint.
	 */
	function selectPaint(): void {
		const button = editor.querySelector<HTMLButtonElement>('.sto-paint-editor__item');

		assert(button);

		button.click();
		fixture.detectChanges();
	}

	it('should load brands and paints on creation', () => {
		expect(paintApiService.getBrands).toHaveBeenCalledTimes(1);
		expect(paintApiService.getPaints).toHaveBeenCalledTimes(1);
	});

	describe('exporting paints', () => {
		it('should notify about a successful export', () => {
			paintApiService.exportPaints.mockReturnValueOnce(of(undefined));

			getButton('Farbdaten exportieren').click();
			fixture.detectChanges();

			expect(paintApiService.exportPaints).toHaveBeenCalledTimes(1);

			expect(notificationService.info).toHaveBeenCalledExactlyOnceWith(
				{
					key: messages.ExportPending,
					scope: Scopes.STREAM_DASHBOARD
				},
				{
					durationMs: null
				}
			);

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
				key: messages.ExportSuccess,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(notificationService.dismiss).toHaveBeenCalledExactlyOnceWith('export-notification');

			expect(notificationService.error).not.toHaveBeenCalled();
			expect(getButton('Farbdaten exportieren').disabled).toBe(false);
		});

		it('should notify about a failed export', () => {
			paintApiService.exportPaints.mockReturnValueOnce(throwError(() => new Error('Export failed')));

			getButton('Farbdaten exportieren').click();
			fixture.detectChanges();

			expect(paintApiService.exportPaints).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
				key: messages.ExportFailed,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(notificationService.dismiss).toHaveBeenCalledExactlyOnceWith('export-notification');

			expect(notificationService.success).not.toHaveBeenCalled();
			expect(getButton('Farbdaten exportieren').disabled).toBe(false);
		});

		it('should keep the export button disabled while exporting', () => {
			const response = new Subject<void>();

			paintApiService.exportPaints.mockReturnValueOnce(response);

			getButton('Farbdaten exportieren').click();
			fixture.detectChanges();

			expect(getButton('Farbdaten exportieren').disabled).toBe(true);
			expect(notificationService.dismiss).not.toHaveBeenCalled();
			expect(notificationService.success).not.toHaveBeenCalled();

			response.next(undefined);
			response.complete();

			fixture.detectChanges();

			expect(getButton('Farbdaten exportieren').disabled).toBe(false);

			expect(notificationService.dismiss).toHaveBeenCalledExactlyOnceWith('export-notification');

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
				key: messages.ExportSuccess,
				scope: Scopes.STREAM_DASHBOARD
			});
		});

		it('should prevent multiple simultaneous exports', () => {
			const response = new Subject<void>();

			paintApiService.exportPaints.mockReturnValueOnce(response);

			const button = getButton('Farbdaten exportieren');

			button.click();
			button.click();

			fixture.detectChanges();

			expect(paintApiService.exportPaints).toHaveBeenCalledTimes(1);
			expect(notificationService.info).toHaveBeenCalledTimes(1);

			response.next(undefined);
			response.complete();

			fixture.detectChanges();
		});
	});

	describe('NFC filter', () => {
		function getPaintItems(): HTMLElement[] {
			return Array.from(editor.querySelectorAll<HTMLElement>('.sto-paint-editor__item'));
		}

		function setNfcFilter(value: 'all' | 'nfc' | 'no-nfc'): void {
			const component = fixture.componentInstance as unknown as {
				selectedNfcFilter: {
					set: (value: 'all' | 'nfc' | 'no-nfc') => void;
				};
			};

			component.selectedNfcFilter.set(value);

			fixture.detectChanges();
		}

		it('should display all paints by default', () => {
			expect(getPaintItems()).toHaveLength(2);
		});

		it('should display only paints with NFC tags', () => {
			setNfcFilter('nfc');

			expect(getPaintItems()).toHaveLength(1);
			expect(getPaintItems()[0].textContent).toContain(paint.name);
		});

		it('should display only paints without NFC tags', () => {
			setNfcFilter('no-nfc');

			expect(getPaintItems()).toHaveLength(1);
			expect(getPaintItems()[0].textContent).toContain(secondPaint.name);
		});

		it('should update the filter after a tag association changes', () => {
			setNfcFilter('no-nfc');

			assignedPaintIds.set(new Set([paint.id, secondPaint.id]));

			fixture.detectChanges();

			expect(getPaintItems()).toHaveLength(0);
		});

		it('should not classify unavailable associations as no NFC', () => {
			setNfcFilter('no-nfc');

			nfcAvailable.set(false);
			nfcLoading.set(true);

			fixture.detectChanges();

			expect(getPaintItems()).toHaveLength(0);
		});

		it('should display all paints when NFC associations are unavailable and the filter is inactive', () => {
			nfcAvailable.set(false);

			fixture.detectChanges();

			expect(getPaintItems()).toHaveLength(2);
		});
	});

	describe('NFC indicator', () => {
		function getNfcIndicators(): NodeListOf<Element> {
			return editor.querySelectorAll('button [title="NFC-Tag zugeordnet"]');
		}

		it('should display an NFC indicator for an assigned paint', () => {
			expect(getNfcIndicators()).toHaveLength(1);
		});

		it('should remove the indicator after removing the association', () => {
			assignedPaintIds.set(new Set());

			fixture.detectChanges();

			expect(getNfcIndicators()).toHaveLength(0);
		});

		it('should display an indicator after assigning another tag', () => {
			assignedPaintIds.set(new Set([paint.id, secondPaint.id]));

			fixture.detectChanges();

			expect(getNfcIndicators()).toHaveLength(2);
		});

		it('should hide indicators when association data is unavailable', () => {
			nfcAvailable.set(false);

			fixture.detectChanges();

			expect(getNfcIndicators()).toHaveLength(0);
		});
	});

	describe('paint editor dialog', () => {
		it('should open the dialog for an existing paint', () => {
			selectPaint();

			expect(dialogService.open).toHaveBeenCalledWith(
				PaintEditorDialogComponent,
				expect.objectContaining({
					componentData: expect.objectContaining({
						paint
					}),
					settings: expect.objectContaining({
						title: paint.name,
						closeOnBackdrop: false
					})
				})
			);
		});

		it('should open the dialog for a new paint', () => {
			getButton('Neue Farbe').click();

			expect(dialogService.open).toHaveBeenCalledWith(
				PaintEditorDialogComponent,
				expect.objectContaining({
					componentData: expect.objectContaining({
						paint: undefined
					})
				})
			);
		});

		it('should prevent multiple editor dialogs', () => {
			selectPaint();
			selectPaint();

			expect(dialogService.open).toHaveBeenCalledTimes(1);
		});

		it('should close the dialog when the catalog is destroyed', () => {
			selectPaint();

			fixture.destroy();

			expect(dialogRef.dispose).toHaveBeenCalledOnce();
		});

		it('should reload paints after the dialog changes the catalog', () => {
			selectPaint();

			const config = dialogService.open.mock.calls[0][1];

			assert(config.componentData);
			config.componentData.onChanged();

			expect(paintApiService.getPaints).toHaveBeenCalledTimes(2);
		});
	});
});
