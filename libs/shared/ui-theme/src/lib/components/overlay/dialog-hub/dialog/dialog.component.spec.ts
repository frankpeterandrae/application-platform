/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../../test-setup';
import type { DialogConfig, DialogTemplateContext } from '../dialog-config.model';
import { DialogRef } from '../dialog-ref';
import { DialogAction, DialogCloseReason } from '../dialog-result.model';
import { DIALOG_HUB_CONFIG, DIALOG_HUB_DATA } from '../dialog-tokens';
import { DialogType } from '../dialog-type.enum';

import { DialogComponent } from './dialog.component';

@Component({
	template: '<p class="dynamic-content">{{ data }}</p>'
})
class TestDialogContentComponent {
	protected readonly data = inject<string>(DIALOG_HUB_DATA);

	private readonly ref = inject<DialogRef<string>>(DialogRef);

	constructor() {
		this.ref.setResultProvider(() => this.data);
	}
}

@Component({
	template: `
		<ng-template #content let-value>
			<p class="template-content">{{ value }}</p>
		</ng-template>
	`
})
class TestTemplateHostComponent {
	public readonly content = viewChild.required<TemplateRef<DialogTemplateContext<string>>>('content');
}

describe('DialogComponent', () => {
	it('should render a reactive title and text with an accessible dialog name', async () => {
		const title = signal('Information');
		const content = signal('First message');

		const config: DialogConfig = {
			type: DialogType.INFO,
			title,
			content
		};

		const ref = new DialogRef<void>('info', {}, vi.fn(), () => undefined);

		await setupTestingModule({
			imports: [DialogComponent],
			providers: [
				{ provide: DIALOG_HUB_CONFIG, useValue: config },
				{ provide: DialogRef, useValue: ref }
			]
		});

		const fixture = TestBed.createComponent(DialogComponent);

		fixture.detectChanges();

		const element = fixture.nativeElement as HTMLElement;
		const dialog = element.querySelector('dialog');
		const heading = element.querySelector('h2');

		expect(dialog?.getAttribute('aria-labelledby')).toBe(heading?.id);
		expect(dialog?.getAttribute('aria-modal')).toBe('true');
		expect(heading?.textContent?.trim()).toBe('Information');
		expect(element.textContent).toContain('First message');
		expect(dialog?.getAttribute('data-dialog-type')).toBe(DialogType.INFO);
		expect(element.querySelector('.dialog-status')?.getAttribute('aria-hidden')).toBe('true');
		expect(element.querySelector('.dialog-status fast-svg')).not.toBeNull();

		title.set('Updated');
		content.set('Second message');

		fixture.detectChanges();

		expect(heading?.textContent?.trim()).toBe('Updated');
		expect(element.textContent).toContain('Second message');
	});

	it('should render template content with the configured data', async () => {
		const config: DialogConfig<string> = {
			type: DialogType.INFO,
			title: 'Template',
			data: 'Red'
		};

		await setupTestingModule({
			imports: [DialogComponent, TestTemplateHostComponent],
			providers: [
				{
					provide: DIALOG_HUB_CONFIG,
					useFactory: () => ({
						...config,
						content: host.componentInstance.content()
					})
				},
				{
					provide: DialogRef,
					useValue: new DialogRef<void>('template', {}, vi.fn(), () => undefined)
				}
			]
		});

		const host = TestBed.createComponent(TestTemplateHostComponent);

		host.detectChanges();

		const fixture = TestBed.createComponent(DialogComponent);

		fixture.detectChanges();

		const element = fixture.nativeElement as HTMLElement;

		expect(element.querySelector('.template-content')?.textContent?.trim()).toBe('Red');
	});

	it('should process dynamic form content and restore actions after unsuccessful confirmation', async () => {
		const response = new Subject<boolean>();
		const onConfirm = vi.fn(() => response);

		const config: DialogConfig<string, string> = {
			type: DialogType.FORM,
			title: 'Editor',
			content: TestDialogContentComponent,
			data: 'Blue',
			actions: {
				onConfirm,
				cancel: {
					label: 'Discard changes'
				}
			}
		};

		const ref = new DialogRef<string>('editor', config.actions, vi.fn());

		await setupTestingModule({
			imports: [DialogComponent, TestDialogContentComponent],
			providers: [
				{ provide: DIALOG_HUB_CONFIG, useValue: config },
				{ provide: DIALOG_HUB_DATA, useValue: config.data },
				{ provide: DialogRef, useValue: ref }
			]
		});

		const fixture = TestBed.createComponent(DialogComponent);

		fixture.detectChanges();

		const element = fixture.nativeElement as HTMLElement;
		const buttons = element.querySelectorAll<HTMLButtonElement>('footer button');

		expect(element.querySelector('.dynamic-content')?.textContent?.trim()).toBe('Blue');
		expect(buttons).toHaveLength(2);
		expect(buttons[0].textContent?.trim()).toBe('Discard changes');
		expect(buttons[1].textContent?.trim()).toBe('Save');
		expect(element.querySelector('.fpa-spinner')).toBeNull();

		buttons[1].click();

		fixture.detectChanges();

		expect(onConfirm).toHaveBeenCalledExactlyOnceWith('Blue');
		expect(buttons[0].disabled).toBe(true);
		expect(buttons[1].disabled).toBe(true);
		expect(element.querySelector('.fpa-spinner')).not.toBeNull();

		response.next(false);

		fixture.detectChanges();

		expect(ref.isClosed).toBe(false);
		expect(buttons[0].disabled).toBe(false);
		expect(buttons[1].disabled).toBe(false);
		expect(element.querySelector('.dialog-status')).toBeNull();
		expect(element.querySelector('.fpa-spinner')).toBeNull();
	});

	it('should execute enabled additional actions without closing the dialog', async () => {
		const disabled = signal(true);
		const callback = vi.fn();

		const actions = {
			additional: [
				{
					id: 'duplicate',
					label: 'Duplicate',
					disabled,
					callback
				}
			]
		};

		const config: DialogConfig = {
			type: DialogType.INFO,
			title: 'Actions',
			showCloseButton: false,
			actions
		};

		const ref = new DialogRef<void>('actions', actions, vi.fn(), () => undefined);

		await setupTestingModule({
			imports: [DialogComponent],
			providers: [
				{ provide: DIALOG_HUB_CONFIG, useValue: config },
				{ provide: DialogRef, useValue: ref }
			]
		});

		const fixture = TestBed.createComponent(DialogComponent);

		fixture.detectChanges();

		const element = fixture.nativeElement as HTMLElement;
		const buttons = element.querySelectorAll<HTMLButtonElement>('footer button');

		expect(element.querySelector('header button')).toBeNull();
		expect(buttons).toHaveLength(2);
		expect(buttons[0].disabled).toBe(true);
		expect(buttons[1].textContent?.trim()).toBe('OK');

		disabled.set(false);

		fixture.detectChanges();

		buttons[0].click();

		expect(callback).toHaveBeenCalledOnce();
		expect(ref.isClosed).toBe(false);

		const next = vi.fn();

		ref.closed.subscribe(next);

		buttons[1].click();

		expect(next).toHaveBeenCalledWith({
			action: DialogAction.CONFIRM,
			reason: DialogCloseReason.BUTTON,
			data: undefined
		});
	});
});
