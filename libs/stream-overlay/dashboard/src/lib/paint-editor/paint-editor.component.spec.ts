/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import type { Paint } from '@application-platform/paint';
import { DialogComponent, DialogService, DialogType, NotificationService } from '@application-platform/shared/ui-theme';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { of, Subject, throwError } from 'rxjs';
import { assert, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';

import { PaintEditorComponent } from './paint-editor.component';

describe('PaintEditorComponent', () => {
	let fixture: ComponentFixture<PaintEditorComponent>;
	let editor: HTMLElement;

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

	const dialogService = {
		open: vi.fn()
	};

	beforeEach(async () => {
		vi.clearAllMocks();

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

	/**
	 * Submits the paint form.
	 */
	function submitForm(): void {
		const form = editor.querySelector('form');

		assert(form);

		form.dispatchEvent(new Event('submit'));
		fixture.detectChanges();
	}

	it('should load brands and paints on creation', () => {
		expect(paintApiService.getBrands).toHaveBeenCalledTimes(1);
		expect(paintApiService.getPaints).toHaveBeenCalledTimes(1);
	});

	it('should load, add and clear alternative paints', () => {
		paintApiService.updatePaint.mockReturnValue(of(paint));

		selectPaint();

		const input = editor.querySelector<HTMLTextAreaElement>('#paint_match_color');

		assert(input);

		expect(input.value).toBe('Word Bearers Red (GW)');

		const submit = (value: string): void => {
			input.value = value;
			input.dispatchEvent(new Event('input'));
			submitForm();
		};

		submit('Word Bearers Red (GW)\n\n Chaotic Red (AP) \nNocturnal Red (VGC)');
		submit(' \n');

		expect(paintApiService.updatePaint).toHaveBeenCalledTimes(2);

		expect(paintApiService.updatePaint).toHaveBeenNthCalledWith(1, {
			...paint,
			matchColor: ['Word Bearers Red (GW)', 'Chaotic Red (AP)', 'Nocturnal Red (VGC)']
		});

		expect(paintApiService.updatePaint.mock.calls[1][0]).not.toHaveProperty('matchColor');
	});

	describe('exporting paints', () => {
		it('should notify about a successful export', () => {
			paintApiService.exportPaints.mockReturnValueOnce(of(undefined));

			getButton('Farbdaten exportieren').click();
			fixture.detectChanges();

			expect(paintApiService.exportPaints).toHaveBeenCalledTimes(1);

			expect(notificationService.info).toHaveBeenCalledExactlyOnceWith('Export läuft …', { durationMs: null });

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith('Farbdaten exportiert.');

			expect(notificationService.dismiss).toHaveBeenCalledExactlyOnceWith('export-notification');

			expect(notificationService.error).not.toHaveBeenCalled();
			expect(getButton('Farbdaten exportieren').disabled).toBe(false);
		});

		it('should notify about a failed export', () => {
			paintApiService.exportPaints.mockReturnValueOnce(throwError(() => new Error('Export failed')));

			getButton('Farbdaten exportieren').click();
			fixture.detectChanges();

			expect(paintApiService.exportPaints).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith('Export fehlgeschlagen.');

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

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith('Farbdaten exportiert.');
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

	describe('updating paints', () => {
		it('should notify about a successful update', () => {
			paintApiService.updatePaint.mockReturnValueOnce(of(paint));

			selectPaint();
			submitForm();

			expect(paintApiService.updatePaint).toHaveBeenCalledExactlyOnceWith(paint);

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith('Farbe erfolgreich gespeichert.');

			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a failed update', () => {
			paintApiService.updatePaint.mockReturnValueOnce(throwError(() => new Error('Update failed')));

			selectPaint();
			submitForm();

			expect(paintApiService.updatePaint).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith('Farbe konnte nicht gespeichert werden.');

			expect(notificationService.success).not.toHaveBeenCalled();
		});
	});

	describe('creating paints', () => {
		/**
		 * Initializes the form with valid values for a new paint.
		 */
		function prepareNewPaint(): void {
			getButton('Neue Farbe').click();

			fixture.detectChanges();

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

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith('Farbe erfolgreich gespeichert.');

			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a failed creation', () => {
			paintApiService.createPaint.mockReturnValueOnce(throwError(() => new Error('Creation failed')));

			prepareNewPaint();
			submitForm();

			expect(paintApiService.createPaint).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith('Farbe konnte nicht gespeichert werden.');

			expect(notificationService.success).not.toHaveBeenCalled();
		});

		it('should not submit an invalid form', () => {
			submitForm();

			expect(paintApiService.createPaint).not.toHaveBeenCalled();
			expect(paintApiService.updatePaint).not.toHaveBeenCalled();
			expect(notificationService.success).not.toHaveBeenCalled();
			expect(notificationService.error).not.toHaveBeenCalled();
		});
	});

	describe('deleting paints', () => {
		/**
		 * Opens the delete confirmation dialog for the selected paint.
		 */
		function openDeleteDialog(): void {
			selectPaint();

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
			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a successfully deleted paint', () => {
			paintApiService.deletePaint.mockReturnValueOnce(of(undefined));

			openDeleteDialog();
			confirmDeletion();

			expect(paintApiService.deletePaint).toHaveBeenCalledExactlyOnceWith(paint.id);

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith('Farbe erfolgreich gelöscht.');

			expect(notificationService.error).not.toHaveBeenCalled();
		});

		it('should notify about a failed deletion', () => {
			paintApiService.deletePaint.mockReturnValueOnce(throwError(() => new Error('Deletion failed')));

			openDeleteDialog();
			confirmDeletion();

			expect(paintApiService.deletePaint).toHaveBeenCalledTimes(1);

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith('Farbe konnte nicht gelöscht werden.');

			expect(notificationService.success).not.toHaveBeenCalled();
		});
	});
});
