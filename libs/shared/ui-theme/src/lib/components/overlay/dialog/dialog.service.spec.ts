/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';
import { type DialogConfigModel, DialogType } from '../../../model/dialog-config.model';

import { DialogService } from './dialog-service';

@Component({
	template: ''
})
class TestDialogComponent {}

describe('DialogService', () => {
	let service: DialogService;
	let backdropClicks: Subject<MouseEvent>;

	const overlayRef = {
		attach: vi.fn(),
		dispose: vi.fn(),
		backdropClick: vi.fn()
	};

	const positionStrategy = {
		global: () => ({
			centerHorizontally: () => ({
				centerVertically: () => ({})
			})
		})
	};

	const overlay = {
		create: vi.fn(),
		position: vi.fn()
	};

	const onClose = vi.fn();
	const defaultData: DialogConfigModel<unknown> = {
		componentData: undefined,
		settings: {
			title: 'Test Dialog',
			type: DialogType.INFO,
			onClose
		}
	};

	beforeEach(async () => {
		vi.resetAllMocks();

		backdropClicks = new Subject<MouseEvent>();

		overlayRef.backdropClick.mockReturnValue(backdropClicks.asObservable());

		overlay.create.mockReturnValue(overlayRef);
		overlay.position.mockReturnValue(positionStrategy);

		await setupTestingModule({
			providers: [
				DialogService,
				{
					provide: Overlay,
					useValue: overlay
				}
			]
		});

		service = TestBed.inject(DialogService);
	});

	it('should be created', () => {
		expect(service).toBeTruthy();
	});

	it('should create an overlay and attach the component', () => {
		const result = service.open(TestDialogComponent, defaultData);

		expect(overlay.create).toHaveBeenCalledOnce();
		expect(overlayRef.attach).toHaveBeenCalledOnce();

		expect(result).toBe(overlayRef as unknown as OverlayRef);
	});

	describe('dialog dimensions', () => {
		it('should use the default dialog dimensions', () => {
			service.open(TestDialogComponent, defaultData);

			expect(overlay.create).toHaveBeenCalledWith(
				expect.objectContaining({
					width: '50vw',
					maxWidth: '90vw',
					maxHeight: '90dvh'
				})
			);
		});

		it('should use the configured dialog dimensions', () => {
			service.open(TestDialogComponent, {
				...defaultData,
				settings: {
					...defaultData.settings,
					width: '56rem',
					maxWidth: '80vw',
					maxHeight: '85dvh'
				}
			});

			expect(overlay.create).toHaveBeenCalledWith(
				expect.objectContaining({
					width: '56rem',
					maxWidth: '80vw',
					maxHeight: '85dvh'
				})
			);
		});

		it('should preserve default limits when only width is configured', () => {
			service.open(TestDialogComponent, {
				...defaultData,
				settings: {
					...defaultData.settings,
					width: '32rem'
				}
			});

			expect(overlay.create).toHaveBeenCalledWith(
				expect.objectContaining({
					width: '32rem',
					maxWidth: '90vw',
					maxHeight: '90dvh'
				})
			);
		});
	});

	describe('backdrop behavior', () => {
		it('should close on backdrop click by default', () => {
			service.open(TestDialogComponent, defaultData);

			backdropClicks.next(new MouseEvent('click'));

			expect(onClose).toHaveBeenCalledOnce();
			expect(overlayRef.dispose).toHaveBeenCalledOnce();
		});

		it('should close on backdrop click when explicitly enabled', () => {
			service.open(TestDialogComponent, {
				...defaultData,
				settings: {
					...defaultData.settings,
					closeOnBackdrop: true
				}
			});

			backdropClicks.next(new MouseEvent('click'));

			expect(onClose).toHaveBeenCalledOnce();
			expect(overlayRef.dispose).toHaveBeenCalledOnce();
		});

		it('should remain open when backdrop closing is disabled', () => {
			service.open(TestDialogComponent, {
				...defaultData,
				settings: {
					...defaultData.settings,
					closeOnBackdrop: false
				}
			});

			backdropClicks.next(new MouseEvent('click'));

			expect(onClose).not.toHaveBeenCalled();
			expect(overlayRef.dispose).not.toHaveBeenCalled();

			expect(overlayRef.backdropClick).not.toHaveBeenCalled();
		});
	});
});
