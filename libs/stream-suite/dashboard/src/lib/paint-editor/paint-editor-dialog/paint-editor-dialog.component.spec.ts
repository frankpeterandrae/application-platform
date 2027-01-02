/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { Paint } from '@application-platform/shared-paint';
import { DIALOG_HUB_DATA, DialogAction, DialogRef, NotificationService } from '@application-platform/shared-ui-theme';
import { NfcLearningService, NfcTagApiService, NfcTagService } from '@application-platform/stream-suite-data-access';
import { EMPTY } from 'rxjs';
import { assert, vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';

import type { PaintEditorDialogData } from './paint-editor-dialog-data.model';
import { PaintEditorDialogComponent } from './paint-editor-dialog.component';

describe('PaintEditorDialogComponent', () => {
	let fixture: ComponentFixture<PaintEditorDialogComponent>;
	let editor: HTMLElement;

	const basePaint: Paint = {
		id: 'two-thin-coats:21-03',
		brand: 'two-thin-coats',
		sku: '21-03',
		name: 'Berserker Red',
		mainColor: '#991115',
		colorGroups: ['red']
	};

	const paint: Paint = {
		...basePaint,
		matchColor: ['Word Bearers Red (GW)']
	};

	const paintApiService = {
		createPaint: vi.fn(),
		updatePaint: vi.fn(),
		deletePaint: vi.fn()
	};
	const notificationService = { success: vi.fn(), error: vi.fn() };

	let dialogRef: DialogRef<Paint>;

	const result = vi.fn();
	const confirmingDelete = signal(false);

	beforeEach(() => {
		vi.clearAllMocks();
		confirmingDelete.set(false);
	});

	async function openEditor(existing?: Paint): Promise<void> {
		const data: PaintEditorDialogData = {
			paint: existing,
			brands: [],
			paints: [paint],
			confirmingDelete
		};

		dialogRef = new DialogRef<Paint>('paint-editor', {}, vi.fn());
		dialogRef.closed.subscribe(result);

		await setupTestingModule({
			imports: [PaintEditorDialogComponent],
			providers: [
				{ provide: DIALOG_HUB_DATA, useValue: data },
				{ provide: DialogRef, useValue: dialogRef },
				{ provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn() } },
				{ provide: NfcTagApiService, useValue: {} },
				{
					provide: NfcTagService,
					useValue: {
						available: () => true,
						findByPaintId: () => []
					}
				},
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
	 * Submits the paint form.
	 */
	function submitForm(): void {
		const form = editor.querySelector('form');

		assert(form);

		form.dispatchEvent(new Event('submit'));
		fixture.detectChanges();
	}

	it.each([
		{
			value: 'Word Bearers Red (GW)\n\n Chaotic Red (AP) \nNocturnal Red (VGC)',
			expected: ['Word Bearers Red (GW)', 'Chaotic Red (AP)', 'Nocturnal Red (VGC)']
		},
		{
			value: ' \n',
			expected: undefined
		}
	])('should normalize alternative paint names for $value', async ({ value, expected }) => {
		await openEditor(paint);

		const input = editor.querySelector<HTMLTextAreaElement>('#paint_match_color');

		assert(input);

		expect(input.value).toBe('Word Bearers Red (GW)');

		input.value = value;
		input.dispatchEvent(new Event('input'));

		submitForm();

		expect(result).toHaveBeenCalledOnce();

		const submitted = result.mock.calls[0][0];

		expect(submitted.action).toBe(DialogAction.CONFIRM);
		expect(submitted.data.matchColor).toEqual(expected);
		expect(submitted.data.id).toBe(paint.id);
	});

	it('should initialize an existing paint and preserve its identity', async () => {
		await openEditor(paint);

		const form = fixture.componentInstance['paintForm'];

		expect(form.controls.brand.disabled).toBe(true);
		expect(form.controls.sku.disabled).toBe(true);
		expect(dialogRef.canConfirm).toBe(true);
		expect(dialogRef.canDismiss).toBe(true);

		dialogRef.confirm();

		expect(result).toHaveBeenCalledWith(
			expect.objectContaining({
				action: DialogAction.CONFIRM,
				data: paint
			})
		);
	});

	it('should validate a new paint and generate its identifier', async () => {
		await openEditor();

		const form = fixture.componentInstance['paintForm'];

		expect(dialogRef.canConfirm).toBe(false);

		submitForm();

		expect(result).not.toHaveBeenCalled();
		expect(form.touched).toBe(true);

		form.patchValue({
			brand: paint.brand,
			sku: paint.sku,
			name: paint.name,
			mainColor: paint.mainColor,
			matchColor: paint.matchColor?.join('\n') ?? '',
			colorGroups: [...paint.colorGroups]
		});

		expect(dialogRef.canConfirm).toBe(true);

		submitForm();

		expect(result).toHaveBeenCalledWith(
			expect.objectContaining({
				action: DialogAction.CONFIRM,
				data: paint
			})
		);
	});

	it('should prevent confirmation while deletion is pending', async () => {
		await openEditor(paint);

		confirmingDelete.set(true);
		fixture.detectChanges();

		expect(dialogRef.canConfirm).toBe(false);

		dialogRef.confirm();

		expect(result).not.toHaveBeenCalled();

		confirmingDelete.set(false);

		expect(dialogRef.canConfirm).toBe(true);
	});

	it('should render the NFC editor only for existing paints', async () => {
		await openEditor(paint);

		expect(editor.querySelector('stream-dashboard-nfc-tag-editor')).not.toBeNull();
		expect(editor.querySelector('dialog')).toBeNull();
		expect(editor.querySelector('footer')).toBeNull();
	});

	it('should omit the NFC editor for new paints', async () => {
		await openEditor();

		expect(editor.querySelector('stream-dashboard-nfc-tag-editor')).toBeNull();
	});

	it('should cancel without returning paint data', async () => {
		await openEditor(paint);

		dialogRef.cancel();

		expect(result).toHaveBeenCalledWith(
			expect.objectContaining({
				action: DialogAction.CANCEL
			})
		);
	});

	it('should preserve optional paint properties when editing an existing paint', async () => {
		const existing: Paint = {
			...basePaint,
			range: 'Standard',
			category: 'Base',
			secondaryColor: '#123456',
			barcode: '1234567890123',
			row: 2,
			column: 4
		};

		await openEditor(existing);

		const form = fixture.componentInstance['paintForm'];

		expect(form.controls.matchColor.value).toBe('');
		expect(dialogRef.canConfirm).toBe(true);

		dialogRef.confirm();

		expect(result).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({
				action: DialogAction.CONFIRM,
				data: existing
			})
		);
	});
});
