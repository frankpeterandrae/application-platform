/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { OverlayContainer, OverlayRef } from '@angular/cdk/overlay';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';

import { DialogHubService } from './dialog-hub.service';
import { DialogAction, DialogCloseReason } from './dialog-result.model';
import { DialogConfirmStrategy, DialogType } from './dialog-type.enum';

describe('DialogHubService', () => {
	let hub: DialogHubService;
	let container: HTMLElement;

	beforeEach(async () => {
		await setupTestingModule({
			providers: [DialogHubService]
		});

		hub = TestBed.inject(DialogHubService);
		container = TestBed.inject(OverlayContainer).getContainerElement();
	});

	afterEach(() => {
		hub.closeAll();
	});

	it('should restore focus and retain the editor when Escape closes a confirmation', () => {
		const trigger = document.createElement('button');

		document.body.append(trigger);

		try {
			trigger.focus();

			const editor = hub.open<undefined, string>({
				type: DialogType.FORM,
				title: 'Editor',
				actions: {
					onConfirm: () => of(true)
				}
			});

			TestBed.tick();

			const field = document.createElement('input');
			const pane = container.querySelector<HTMLElement>('.dialog-panel');

			if (!pane) {
				throw new Error('Missing editor');
			}
			expect(pane.style.width).toBe('48rem');

			pane.append(field);
			field.focus();

			const dialog = hub.open({
				type: DialogType.CONFIRM,
				title: 'Confirm'
			});

			TestBed.tick();

			const panels = container.querySelectorAll<HTMLElement>('.dialog-panel');

			expect(panels).toHaveLength(2);
			expect(panels[1].style.width).toBe('30rem');

			const next = vi.fn();

			dialog.closed.subscribe(next);

			expect(hub.openCount()).toBe(2);
			expect(pane.parentElement?.inert).toBe(true);

			document.body.dispatchEvent(
				new KeyboardEvent('keydown', {
					key: 'Enter',
					bubbles: true
				})
			);

			expect(hub.openCount()).toBe(2);
			expect(dialog.isClosed).toBe(false);
			expect(next).not.toHaveBeenCalled();

			document.body.dispatchEvent(
				new KeyboardEvent('keydown', {
					key: 'Escape',
					bubbles: true
				})
			);

			expect(next).toHaveBeenCalledWith({
				action: DialogAction.CANCEL,
				reason: DialogCloseReason.ESCAPE
			});

			expect(pane.parentElement?.inert).toBe(false);
			expect(document.activeElement).toBe(field);
			expect(editor.isClosed).toBe(false);

			editor.close();

			expect(document.activeElement).toBe(trigger);
		} finally {
			trigger.remove();
		}
	});

	it('should wait for form data and ignore the backdrop by default', () => {
		const onConfirm = vi.fn(() => of(true));

		const ref = hub.open<undefined, string>({
			type: DialogType.FORM,
			title: 'Edit',
			actions: { onConfirm }
		});

		TestBed.tick();

		const backdrop = container.querySelector<HTMLElement>('.cdk-overlay-backdrop');

		expect(backdrop).toBeTruthy();

		backdrop?.click();

		expect(ref.canConfirm).toBe(false);

		ref.setResultProvider(() => 'red');
		ref.confirm();

		expect(onConfirm).toHaveBeenCalledWith('red');
		expect(hub.hasOpenDialogs()).toBe(false);
	});

	it('should allow controlled confirmation without form data', () => {
		const ref = hub.open({
			type: DialogType.CONFIRM,
			title: 'Delete',
			confirmStrategy: DialogConfirmStrategy.CONTROLLED,
			actions: {
				onConfirm: () => of(true)
			}
		});

		ref.confirm();

		expect(ref.isClosed).toBe(true);
	});

	it('should preserve the original focus target when removing a background dialog', () => {
		const trigger = document.createElement('button');

		document.body.append(trigger);

		try {
			trigger.focus();

			const first = hub.open({
				type: DialogType.INFO,
				title: 'One'
			});

			TestBed.tick();

			const firstPane = container.querySelector<HTMLElement>('.dialog-panel');

			expect(firstPane?.contains(document.activeElement)).toBe(true);

			const second = hub.open({
				type: DialogType.INFO,
				title: 'Two',
				closeOnEscape: false
			});

			TestBed.tick();

			first.close();

			document.body.dispatchEvent(
				new KeyboardEvent('keydown', {
					key: 'Escape',
					bubbles: true
				})
			);

			expect(hub.openCount()).toBe(1);
			expect(second.isClosed).toBe(false);

			hub.closeAll();

			expect(container.querySelector('.dialog-panel')).toBeNull();
			expect(document.activeElement).toBe(trigger);
		} finally {
			trigger.remove();
		}
	});

	it('should apply custom dimensions while preserving unspecified defaults', () => {
		const first = hub.open({
			type: DialogType.INFO,
			title: 'Custom dimensions',
			width: '60rem',
			maxWidth: '95vw',
			maxHeight: '75dvh'
		});

		TestBed.tick();

		const pane = container.querySelector<HTMLElement>('.dialog-panel');

		expect(pane?.style.width).toBe('60rem');
		expect(pane?.style.maxWidth).toBe('95vw');
		expect(pane?.style.maxHeight).toBe('75dvh');

		first.close();

		hub.open({
			type: DialogType.INFO,
			title: 'Custom width',
			width: '40rem'
		});

		TestBed.tick();

		const nextPane = container.querySelector<HTMLElement>('.dialog-panel');

		expect(nextPane?.style.width).toBe('40rem');
		expect(nextPane?.style.maxWidth).toBe('90vw');
		expect(nextPane?.style.maxHeight).toBe('90dvh');
	});

	it('should dismiss only the topmost dialog through its backdrop', () => {
		const first = hub.open({
			type: DialogType.INFO,
			title: 'Information'
		});

		const second = hub.open({
			type: DialogType.CONFIRM,
			title: 'Confirmation'
		});

		TestBed.tick();

		const next = vi.fn();

		second.closed.subscribe(next);

		const backdrops = container.querySelectorAll<HTMLElement>('.cdk-overlay-backdrop');

		expect(backdrops).toHaveLength(2);

		backdrops[0].click();

		expect(hub.openCount()).toBe(2);
		expect(next).not.toHaveBeenCalled();

		backdrops[1].click();

		expect(next).toHaveBeenCalledExactlyOnceWith({
			action: DialogAction.CANCEL,
			reason: DialogCloseReason.BACKDROP
		});

		expect(second.isClosed).toBe(true);
		expect(first.isClosed).toBe(false);
		expect(hub.openCount()).toBe(1);

		backdrops[0].click();

		expect(first.isClosed).toBe(true);
		expect(hub.hasOpenDialogs()).toBe(false);
	});

	it('should clean up a failed overlay attachment and preserve the previous dialog', () => {
		const editor = hub.open({
			type: DialogType.INFO,
			title: 'Editor'
		});

		TestBed.tick();

		const error = new Error('Overlay attachment failed');

		const attach = vi.spyOn(OverlayRef.prototype, 'attach').mockImplementationOnce(() => {
			throw error;
		});

		try {
			expect(() =>
				hub.open({
					type: DialogType.CONFIRM,
					title: 'Confirmation'
				})
			).toThrow(error);

			expect(hub.openCount()).toBe(1);
			expect(editor.isClosed).toBe(false);
			expect(container.querySelectorAll('.dialog-panel')).toHaveLength(1);

			const pane = container.querySelector<HTMLElement>('.dialog-panel');

			expect(pane?.parentElement?.inert).toBe(false);
		} finally {
			attach.mockRestore();
		}
	});
});
