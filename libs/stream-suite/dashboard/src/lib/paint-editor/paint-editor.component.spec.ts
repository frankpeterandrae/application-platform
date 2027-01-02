/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { Scopes } from '@application-platform/shared-angular';
import type { Paint, PaintId } from '@application-platform/shared-paint';
import { type DialogConfig, DialogHubService, DialogRef, DialogType, NotificationService } from '@application-platform/shared-ui-theme';
import { NfcTagService } from '@application-platform/stream-suite-data-access';
import { PaintApiService } from '@application-platform/stream-suite-paint-api';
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
	const messages = i18nTextModules['stream-suite-dashboard'].PaintEditor.msg;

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
		exportPaints: vi.fn(),
		createPaint: vi.fn(),
		updatePaint: vi.fn(),
		deletePaint: vi.fn()
	};

	const notificationService = {
		info: vi.fn(() => 'export-notification'),
		success: vi.fn(),
		warning: vi.fn(),
		error: vi.fn(),
		dismiss: vi.fn()
	};

	let editorRef: DialogRef<Paint>;
	let confirmationRef: DialogRef<void>;

	type EditorConfig = DialogConfig<PaintEditorDialogData, Paint> & {
		readonly type: DialogType.FORM;
	};

	type DeleteConfig = DialogConfig & {
		readonly type: DialogType.CONFIRM;
	};

	const dialogHub = {
		open: vi.fn((config: EditorConfig | DeleteConfig) => {
			if (config.type === DialogType.FORM) {
				editorRef = new DialogRef<Paint>('paint-editor', config.actions ?? {}, vi.fn(), () => paint);

				return editorRef;
			}

			confirmationRef = new DialogRef<void>('delete-confirmation', config.actions ?? {}, vi.fn(), () => undefined);

			return confirmationRef;
		})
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
					provide: DialogHubService,
					useValue: dialogHub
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
		it('should open a single editor for an existing paint', () => {
			selectPaint();
			selectPaint();

			expect(dialogHub.open).toHaveBeenCalledExactlyOnceWith(
				expect.objectContaining({
					type: DialogType.FORM,
					title: paint.name,
					content: PaintEditorDialogComponent,
					closeOnBackdrop: false,
					data: expect.objectContaining({ paint })
				})
			);
		});

		it('should create a new paint without offering deletion', () => {
			paintApiService.createPaint.mockReturnValueOnce(of(paint));

			getButton('Neue Farbe').click();

			const config = dialogHub.open.mock.calls[0][0];

			expect(config.actions?.additional).toEqual([]);

			editorRef.confirm();

			expect(paintApiService.createPaint).toHaveBeenCalledExactlyOnceWith(paint);
			expect(paintApiService.updatePaint).not.toHaveBeenCalled();
			expect(editorRef.isClosed).toBe(true);

			expect(notificationService.success).toHaveBeenCalledWith({
				key: messages.Saved,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(paintApiService.getPaints).toHaveBeenCalledTimes(2);
		});

		it('should prevent duplicate updates and close after successful processing', () => {
			const response = new Subject<Paint>();

			paintApiService.updatePaint.mockReturnValueOnce(response);

			selectPaint();

			editorRef.confirm();
			editorRef.confirm();
			editorRef.cancel();

			expect(editorRef.busy()).toBe(true);
			expect(editorRef.isClosed).toBe(false);
			expect(paintApiService.updatePaint).toHaveBeenCalledExactlyOnceWith(paint);

			response.next(paint);

			expect(editorRef.isClosed).toBe(true);
			expect(paintApiService.getPaints).toHaveBeenCalledTimes(2);

			expect(notificationService.success).toHaveBeenCalledWith({
				key: messages.Saved,
				scope: Scopes.STREAM_DASHBOARD
			});
		});

		it.each(['create', 'update'])('should keep the editor open after a failed %s', (operation) => {
			const failure = throwError(() => new Error('Save failed'));

			if (operation === 'create') {
				paintApiService.createPaint.mockReturnValueOnce(failure);
				getButton('Neue Farbe').click();
			} else {
				paintApiService.updatePaint.mockReturnValueOnce(failure);
				selectPaint();
			}

			editorRef.confirm();

			expect(editorRef.isClosed).toBe(false);
			expect(editorRef.busy()).toBe(false);
			expect(editorRef.canConfirm).toBe(true);
			expect(paintApiService.getPaints).toHaveBeenCalledOnce();

			expect(notificationService.error).toHaveBeenCalledWith({
				key: messages.SaveFailed,
				scope: Scopes.STREAM_DASHBOARD
			});
		});

		it('should preserve the editor when deletion is cancelled', () => {
			selectPaint();

			editorRef.executeAction('delete');

			expect(dialogHub.open).toHaveBeenLastCalledWith(
				expect.objectContaining({
					type: DialogType.CONFIRM
				})
			);

			confirmationRef.cancel();

			expect(confirmationRef.isClosed).toBe(true);
			expect(editorRef.isClosed).toBe(false);
			expect(paintApiService.deletePaint).not.toHaveBeenCalled();

			editorRef.executeAction('delete');

			expect(dialogHub.open).toHaveBeenCalledTimes(3);
		});

		it('should close both dialogs after successful deletion', () => {
			paintApiService.deletePaint.mockReturnValueOnce(of(undefined));

			selectPaint();

			editorRef.executeAction('delete');
			confirmationRef.confirm();

			expect(paintApiService.deletePaint).toHaveBeenCalledExactlyOnceWith(paint.id);
			expect(confirmationRef.isClosed).toBe(true);
			expect(editorRef.isClosed).toBe(true);
			expect(paintApiService.getPaints).toHaveBeenCalledTimes(2);

			expect(notificationService.success).toHaveBeenCalledWith({
				key: messages.Deleted,
				scope: Scopes.STREAM_DASHBOARD
			});
		});

		it('should allow retrying a failed deletion', () => {
			paintApiService.deletePaint
				.mockReturnValueOnce(throwError(() => new Error('Delete failed')))
				.mockReturnValueOnce(of(undefined));

			selectPaint();

			editorRef.executeAction('delete');
			confirmationRef.confirm();

			expect(confirmationRef.isClosed).toBe(false);
			expect(confirmationRef.busy()).toBe(false);
			expect(editorRef.isClosed).toBe(false);

			expect(notificationService.error).toHaveBeenCalledWith({
				key: messages.DeleteFailed,
				scope: Scopes.STREAM_DASHBOARD
			});

			confirmationRef.confirm();

			expect(confirmationRef.isClosed).toBe(true);
			expect(editorRef.isClosed).toBe(true);
		});

		it('should release pending requests when the catalog is destroyed', () => {
			const response = new Subject<Paint>();

			paintApiService.updatePaint.mockReturnValueOnce(response);

			selectPaint();
			editorRef.confirm();

			expect(response.observed).toBe(true);

			fixture.destroy();

			expect(editorRef.isClosed).toBe(true);
			expect(response.observed).toBe(false);
		});

		it('should close the confirmation and editor when destroyed', () => {
			selectPaint();

			editorRef.executeAction('delete');

			fixture.destroy();

			expect(confirmationRef.isClosed).toBe(true);
			expect(editorRef.isClosed).toBe(true);
		});

		it('should allow retrying deletion when opening the confirmation fails', () => {
			selectPaint();

			const error = new Error('Failed to open confirmation');

			dialogHub.open.mockImplementationOnce(() => {
				throw error;
			});

			expect(() => editorRef.executeAction('delete')).toThrow(error);

			expect(editorRef.isClosed).toBe(false);
			expect(paintApiService.deletePaint).not.toHaveBeenCalled();

			editorRef.executeAction('delete');

			expect(dialogHub.open).toHaveBeenCalledTimes(3);
			expect(confirmationRef.isClosed).toBe(false);

			confirmationRef.cancel();

			expect(editorRef.isClosed).toBe(false);
		});
	});
});
