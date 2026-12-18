/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { OverlayRef } from '@angular/cdk/overlay';
import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';
import { DialogConfigModel, DialogType } from '../../../model/dialog-config.model';
import { ButtonComponent } from '../../actions/button/button.component';

import { DIALOG_DATA } from './dialog-tokens';
import { DialogComponent } from './dialog.component';

@Component({
	imports: [DialogComponent],
	template: `
		<theme-dialog>
			<p class="projected-content">Projected content</p>
		</theme-dialog>
	`
})
class DialogHostComponent {}

describe('DialogComponent', () => {
	let fixture: ComponentFixture<DialogComponent>;
	let dispose: ReturnType<typeof vi.fn>;
	let onAccept: ReturnType<typeof vi.fn<() => void>>;
	let onDecline: ReturnType<typeof vi.fn<() => void>>;

	const getButtons = (): ButtonComponent[] =>
		fixture.debugElement.queryAll(By.directive(ButtonComponent)).map((element) => element.componentInstance as ButtonComponent);

	beforeEach(async () => {
		dispose = vi.fn();
		onAccept = vi.fn();
		onDecline = vi.fn();

		const data: DialogConfigModel<unknown> = {
			componentData: undefined,
			settings: {
				title: 'Test Dialog',
				type: DialogType.CONFIRM,
				content: 'Dialog content',
				onAccept,
				onDecline
			}
		};

		await setupTestingModule({
			imports: [DialogComponent],
			providers: [
				{
					provide: OverlayRef,
					useValue: { dispose }
				},
				{
					provide: DIALOG_DATA,
					useValue: data
				}
			]
		});

		fixture = TestBed.createComponent(DialogComponent);
		fixture.detectChanges();
	});

	it('should render the dialog title and content', () => {
		const title = fixture.nativeElement.querySelector('h2');
		const content = fixture.nativeElement.querySelector('.dialog-content');

		expect(title.textContent?.trim()).toBe('Test Dialog');
		expect(content.textContent?.trim()).toBe('Dialog content');
	});

	it('should render a semantic dialog associated with its title', () => {
		const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;

		const title = dialog.querySelector('h2') as HTMLHeadingElement;

		expect(dialog.hasAttribute('open')).toBe(true);
		expect(dialog.getAttribute('aria-modal')).toBe('true');
		expect(title.id).not.toBe('');
		expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
	});

	it('should render the translated default action labels', () => {
		const [closeButton, declineButton, acceptButton] = getButtons();

		expect(closeButton.ariaLabel()).toBe('Close');
		expect(declineButton.buttonText()).toBe('Cancel');
		expect(acceptButton.buttonText()).toBe('Confirm');
	});

	it('should close the dialog from the close button', () => {
		const [closeButton] = getButtons();

		closeButton.buttonClick.emit();

		expect(dispose).toHaveBeenCalledOnce();
	});

	it('should accept the dialog and close it', () => {
		const [, , acceptButton] = getButtons();

		acceptButton.buttonClick.emit();

		expect(onAccept).toHaveBeenCalledOnce();
		expect(onDecline).not.toHaveBeenCalled();
		expect(dispose).toHaveBeenCalledOnce();
	});

	it('should decline the dialog and close it', () => {
		const [, declineButton] = getButtons();

		declineButton.buttonClick.emit();

		expect(onDecline).toHaveBeenCalledOnce();
		expect(onAccept).not.toHaveBeenCalled();
		expect(dispose).toHaveBeenCalledOnce();
	});

	it('should render projected content', () => {
		const hostFixture = TestBed.createComponent(DialogHostComponent);

		hostFixture.detectChanges();

		const content = hostFixture.nativeElement.querySelector('.projected-content');

		expect(content).not.toBeNull();
		expect(content.textContent?.trim()).toBe('Projected content');
	});
});
