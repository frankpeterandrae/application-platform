/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { OverlayRef } from '@angular/cdk/overlay';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Scopes } from '@application-platform/shared-angular';
import type { Paint } from '@application-platform/shared-paint';
import {
	DIALOG_DATA,
	DialogComponent,
	type DialogConfigModel,
	DialogService,
	DialogType,
	NotificationService
} from '@application-platform/shared-ui-theme';
import { NfcLearningService, NfcTagApiService, NfcTagService } from '@application-platform/stream-overlay-data-access';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { assert, vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';
import { i18nTextModules } from '../../i18n/i18n';

import type { PaintEditorDialogData } from './paint-editor-dialog-data.model';
import { PaintEditorDialogComponent } from './paint-editor-dialog.component';

describe('PaintEditorDialogComponent', () => {
	let fixture: ComponentFixture<PaintEditorDialogComponent>;
	let editor: HTMLElement;

	const messages = i18nTextModules['stream-overlay-dashboard'].PaintEditorDialog.msg;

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
		createPaint: vi.fn(),
		updatePaint: vi.fn(),
		deletePaint: vi.fn()
	};
	const notificationService = { success: vi.fn(), error: vi.fn() };
	const overlayRef = { dispose: vi.fn() };
	const onChanged = vi.fn();
	const dialogService = {
		open: vi.fn((_component: unknown, _config: DialogConfigModel<Paint>) => {
			const detached = new Subject<void>();

			return {
				dispose: vi.fn(() => {
					detached.next();
					detached.complete();
				}),
				detachments: () => detached.asObservable()
			};
		})
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	/**
	 * Opens the form for an existing paint or an empty catalog entry.
	 *
	 * @param existing - Paint to edit, if any.
	 */
	async function openEditor(existing?: Paint): Promise<void> {
		const data: PaintEditorDialogData = { paint: existing, brands: [], paints: [paint], onChanged };
		await setupTestingModule({
			imports: [PaintEditorDialogComponent],
			providers: [
				{ provide: DIALOG_DATA, useValue: { componentData: data, settings: { title: 'Neue Farbe' } } },
				{ provide: OverlayRef, useValue: overlayRef },
				{ provide: PaintApiService, useValue: paintApiService },
				{ provide: NotificationService, useValue: notificationService },
				{ provide: DialogService, useValue: dialogService },
				{ provide: NfcTagApiService, useValue: {} },
				{ provide: NfcTagService, useValue: { available: () => true, findByPaintId: () => [] } },
				{
					provide: NfcLearningService,
					useValue: {
						connected: () => false,
						ready: () => false,
						active: () => false,
						occupied: () => false,
						tagDetected$: EMPTY,
						error$: EMPTY
					}
				}
			]
		});
		fixture = TestBed.createComponent(PaintEditorDialogComponent);
		editor = fixture.nativeElement as HTMLElement;
		fixture.detectChanges();
	}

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
	 * Submits the paint form.
	 */
	function submitForm(): void {
		const form = editor.querySelector('form');

		assert(form);

		form.dispatchEvent(new Event('submit'));
		fixture.detectChanges();
	}

	it.each([
		{ action: 'add', value: 'Word Bearers Red (GW)\n\n Chaotic Red (AP) \nNocturnal Red (VGC)' },
		{ action: 'clear', value: ' \n' }
	])('should load and $action alternative paints', async ({ action, value }) => {
		paintApiService.updatePaint.mockReturnValueOnce(of(paint));
		await openEditor(paint);

		const input = editor.querySelector<HTMLTextAreaElement>('#paint_match_color');
		assert(input);
		expect(input.value).toBe('Word Bearers Red (GW)');

		input.value = value;
		input.dispatchEvent(new Event('input'));
		submitForm();

		expect(paintApiService.updatePaint).toHaveBeenCalledOnce();
		if (action === 'clear') {
			expect(paintApiService.updatePaint.mock.calls[0][0]).not.toHaveProperty('matchColor');
		} else {
			expect(paintApiService.updatePaint).toHaveBeenCalledWith({
				...paint,
				matchColor: ['Word Bearers Red (GW)', 'Chaotic Red (AP)', 'Nocturnal Red (VGC)']
			});
		}
	});

	describe('updating paints', () => {
		beforeEach(() => openEditor(paint));

		it('should notify about a successful update', () => {
			paintApiService.updatePaint.mockReturnValueOnce(of(paint));

			submitForm();

			expect(paintApiService.updatePaint).toHaveBeenCalledExactlyOnceWith(paint);

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
				key: messages.Saved,
				scope: Scopes.STREAM_DASHBOARD
			});
			expect(onChanged).toHaveBeenCalledOnce();
			expect(overlayRef.dispose).toHaveBeenCalledOnce();

			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a failed update', () => {
			paintApiService.updatePaint.mockReturnValueOnce(throwError(() => new Error('Update failed')));

			submitForm();

			expect(paintApiService.updatePaint).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
				key: messages.SaveFailed,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(notificationService.success).not.toHaveBeenCalled();
			expect(onChanged).not.toHaveBeenCalled();
			expect(overlayRef.dispose).not.toHaveBeenCalled();
		});
	});

	describe('creating paints', () => {
		beforeEach(() => openEditor());

		/**
		 * Initializes the form with valid values for a new paint.
		 */
		function prepareNewPaint(): void {
			const form = fixture.componentInstance['paintForm'];

			form.patchValue({
				brand: paint.brand,
				sku: paint.sku,
				name: paint.name,
				mainColor: paint.mainColor,
				matchColor: paint.matchColor?.join('\n') ?? '',
				colorGroups: [...paint.colorGroups]
			});

			fixture.detectChanges();
		}

		it('should notify about a successfully created paint', () => {
			paintApiService.createPaint.mockReturnValueOnce(of(paint));

			prepareNewPaint();
			submitForm();

			expect(paintApiService.createPaint).toHaveBeenCalledExactlyOnceWith(paint);

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
				key: messages.Saved,
				scope: Scopes.STREAM_DASHBOARD
			});
			expect(onChanged).toHaveBeenCalledOnce();
			expect(overlayRef.dispose).toHaveBeenCalledOnce();

			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a failed creation', () => {
			paintApiService.createPaint.mockReturnValueOnce(throwError(() => new Error('Creation failed')));

			prepareNewPaint();
			submitForm();

			expect(paintApiService.createPaint).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
				key: messages.SaveFailed,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(notificationService.success).not.toHaveBeenCalled();
			expect(onChanged).not.toHaveBeenCalled();
			expect(overlayRef.dispose).not.toHaveBeenCalled();
		});

		it('should not submit an invalid form', () => {
			submitForm();

			expect(paintApiService.createPaint).not.toHaveBeenCalled();
			expect(paintApiService.updatePaint).not.toHaveBeenCalled();
			expect(notificationService.success).not.toHaveBeenCalled();
			expect(onChanged).not.toHaveBeenCalled();
			expect(overlayRef.dispose).not.toHaveBeenCalled();
			expect(notificationService.error).not.toHaveBeenCalled();
		});
	});

	describe('deleting paints', () => {
		beforeEach(() => openEditor(paint));

		/**
		 * Opens the delete confirmation dialog for the selected paint.
		 */
		function openDeleteDialog(): void {
			getButton('Löschen').click();
			fixture.detectChanges();
		}

		/**
		 * Confirms deletion through the dialog callback.
		 */
		function confirmDeletion(): void {
			const config = dialogService.open.mock.calls[0]?.[1];

			assert(config?.settings.onAccept);

			config.settings.onAccept();

			fixture.detectChanges();
		}

		it('should request confirmation before deleting a paint', () => {
			openDeleteDialog();

			expect(dialogService.open).toHaveBeenCalledExactlyOnceWith(
				DialogComponent,
				expect.objectContaining({
					componentData: paint,
					settings: expect.objectContaining({
						type: DialogType.CONFIRM,
						title: 'Farbe löschen',
						content: 'Soll "Berserker Red" wirklich gelöscht werden?',
						acceptText: 'Löschen',
						declineText: 'Abbrechen',
						onAccept: expect.any(Function)
					})
				})
			);

			expect(paintApiService.deletePaint).not.toHaveBeenCalled();
			expect(notificationService.success).not.toHaveBeenCalled();
			expect(onChanged).not.toHaveBeenCalled();
			expect(overlayRef.dispose).not.toHaveBeenCalled();
			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a successfully deleted paint', () => {
			paintApiService.deletePaint.mockReturnValueOnce(of(undefined));

			openDeleteDialog();
			confirmDeletion();

			expect(paintApiService.deletePaint).toHaveBeenCalledExactlyOnceWith(paint.id);

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
				key: messages.Deleted,
				scope: Scopes.STREAM_DASHBOARD
			});
			expect(onChanged).toHaveBeenCalledOnce();
			expect(overlayRef.dispose).toHaveBeenCalledOnce();

			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a failed deletion', () => {
			paintApiService.deletePaint.mockReturnValueOnce(throwError(() => new Error('Deletion failed')));

			openDeleteDialog();
			confirmDeletion();

			expect(paintApiService.deletePaint).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
				key: messages.DeleteFailed,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(notificationService.success).not.toHaveBeenCalled();
			expect(onChanged).not.toHaveBeenCalled();
			expect(overlayRef.dispose).not.toHaveBeenCalled();
		});

		it('should allow editing again after declining deletion', () => {
			openDeleteDialog();

			const config = dialogService.open.mock.lastCall?.[1];

			config?.settings.onDecline?.();

			dialogService.open.mock.results.at(-1)?.value.dispose();

			fixture.detectChanges();

			expect(paintApiService.deletePaint).not.toHaveBeenCalled();

			expect(overlayRef.dispose).not.toHaveBeenCalled();

			expect(getButton('Speichern').disabled).toBe(false);
			expect(getButton('Abbrechen').disabled).toBe(false);
			expect(getButton('Löschen').disabled).toBe(false);
		});
	});

	describe('dialog lifecycle', () => {
		it('should close without saving when cancelled', async () => {
			await openEditor(paint);

			getButton('Abbrechen').click();

			expect(overlayRef.dispose).toHaveBeenCalledOnce();

			expect(paintApiService.createPaint).not.toHaveBeenCalled();

			expect(paintApiService.updatePaint).not.toHaveBeenCalled();

			expect(paintApiService.deletePaint).not.toHaveBeenCalled();

			expect(onChanged).not.toHaveBeenCalled();
		});

		it('should close on Escape', async () => {
			await openEditor(paint);

			const dialog = editor.querySelector('dialog');

			assert(dialog);

			dialog.dispatchEvent(
				new KeyboardEvent('keydown', {
					key: 'Escape',
					bubbles: true
				})
			);

			expect(overlayRef.dispose).toHaveBeenCalledOnce();
		});

		it('should not render the NFC editor for a new paint', async () => {
			await openEditor();

			expect(editor.querySelector('stream-dashboard-nfc-tag-editor')).toBeNull();
		});

		it('should render the NFC editor for an existing paint', async () => {
			await openEditor(paint);

			expect(editor.querySelector('stream-dashboard-nfc-tag-editor')).not.toBeNull();
		});

		it('should keep the dialog open until saving completes', async () => {
			await openEditor(paint);

			const response = new Subject<Paint>();

			paintApiService.updatePaint.mockReturnValue(response);

			submitForm();

			expect(overlayRef.dispose).not.toHaveBeenCalled();
			expect(onChanged).not.toHaveBeenCalled();

			expect(getButton('Speichern').disabled).toBe(true);
			expect(getButton('Abbrechen').disabled).toBe(true);
			expect(getButton('Löschen').disabled).toBe(true);

			response.next(paint);
			response.complete();

			expect(overlayRef.dispose).toHaveBeenCalledOnce();
			expect(onChanged).toHaveBeenCalledOnce();
		});

		it('should prevent multiple simultaneous save requests', async () => {
			await openEditor(paint);

			const response = new Subject<Paint>();

			paintApiService.updatePaint.mockReturnValue(response);

			submitForm();
			submitForm();

			expect(paintApiService.updatePaint).toHaveBeenCalledOnce();

			response.next(paint);
			response.complete();
		});

		it('should not close on Escape while saving', async () => {
			await openEditor(paint);

			const response = new Subject<Paint>();

			paintApiService.updatePaint.mockReturnValue(response);

			submitForm();

			const dialog = editor.querySelector('dialog');

			assert(dialog);

			dialog.dispatchEvent(
				new KeyboardEvent('keydown', {
					key: 'Escape',
					bubbles: true
				})
			);

			expect(overlayRef.dispose).not.toHaveBeenCalled();

			response.next(paint);
			response.complete();
		});

		it('should unsubscribe from pending requests on destruction', async () => {
			await openEditor(paint);

			const response = new Subject<Paint>();

			paintApiService.updatePaint.mockReturnValue(response);

			submitForm();

			expect(response.observed).toBe(true);

			fixture.destroy();

			expect(response.observed).toBe(false);

			response.next(paint);

			expect(notificationService.success).not.toHaveBeenCalled();

			expect(onChanged).not.toHaveBeenCalled();
		});

		it('should close the delete confirmation on destruction', async () => {
			await openEditor(paint);

			getButton('Löschen').click();

			const dialog = dialogService.open.mock.results.at(-1)?.value;

			assert(dialog);

			fixture.destroy();

			expect(dialog.dispose).toHaveBeenCalledOnce();

			expect(paintApiService.deletePaint).not.toHaveBeenCalled();
		});

		it('should render a native open dialog', async () => {
			await openEditor(paint);

			const dialog = editor.querySelector('dialog');

			assert(dialog);

			expect(dialog.open).toBe(true);
			expect(dialog.getAttribute('aria-modal')).toBe('true');

			expect(dialog.getAttribute('aria-labelledby')).toBe('paint-editor-dialog-title');
		});
	});
});
