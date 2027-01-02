/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, isSignal, TemplateRef } from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { ButtonColorDefinition, IconDefinition } from '../../../../enums';
import { i18nTextModules } from '../../../../i18n/i18n';
import { ButtonComponent } from '../../../actions/button/button.component';
import type { DialogButton, DialogText } from '../dialog-action.model';
import { DialogRef } from '../dialog-ref';
import { DialogCloseReason } from '../dialog-result.model';
import { DIALOG_HUB_CONFIG } from '../dialog-tokens';
import { DialogType } from '../dialog-type.enum';

const labels = i18nTextModules['shared-ui-theme'].Dialog.lbl;

const dialogIcons: Record<DialogType, IconDefinition | null> = {
	[DialogType.INFO]: IconDefinition.INFO,
	[DialogType.SUCCESS]: IconDefinition.CHECK,
	[DialogType.WARNING]: IconDefinition.ATTENTION,
	[DialogType.ERROR]: IconDefinition.ERROR,
	[DialogType.CONFIRM]: IconDefinition.ATTENTION,
	[DialogType.FORM]: null
};

/**
 * Renders the shared dialog frame, content and configured actions.
 */
@Component({
	selector: 'theme-dialog',
	imports: [ButtonComponent, FastSvgComponent, NgComponentOutlet, NgTemplateOutlet],
	providers: [provideTranslocoScope(Scopes.THEME)],
	templateUrl: './dialog.component.html',
	styleUrl: './dialog.component.scss',
	host: {
		class: 'fpa-block fpa-width-100'
	}
})
export class DialogComponent {
	protected readonly config = inject(DIALOG_HUB_CONFIG);
	protected readonly ref = inject<DialogRef<unknown>>(DialogRef);

	protected readonly titleId = `${this.ref.id}-title`;
	protected readonly statusIcon = dialogIcons[this.config.type];

	protected readonly title = computed(() => this.text(this.config.title));

	protected readonly context = {
		$implicit: this.config.data,
		data: this.config.data
	};

	protected readonly content = computed(() => {
		const value = this.config.content;

		if (value instanceof TemplateRef) {
			return {
				kind: 'template',
				value
			} as const;
		}

		if (typeof value === 'string' || isSignal(value)) {
			return {
				kind: 'text',
				value: this.text(value)
			} as const;
		}

		return {
			kind: 'component',
			value: value ?? null
		} as const;
	});

	protected readonly confirm = this.config.actions?.confirm;
	protected readonly cancel = this.resolveCancel();
	protected readonly additional = this.config.actions?.additional ?? [];

	protected readonly closeLabel = translateSignal(labels.Close);
	protected readonly cancelLabel = translateSignal(labels.Decline);
	protected readonly confirmLabel = translateSignal(this.defaultConfirmKey());

	protected readonly colors = ButtonColorDefinition;
	protected readonly icons = IconDefinition;
	protected readonly button = DialogCloseReason.BUTTON;

	/**
	 * Resolves static and reactive dialog text.
	 *
	 * @param value Static text or a reactive text signal.
	 * @returns Current text value.
	 */
	protected text(value: DialogText): string {
		return isSignal(value) ? value() : value;
	}

	private defaultConfirmKey(): string {
		switch (this.config.type) {
			case DialogType.FORM:
				return labels.Save;

			case DialogType.CONFIRM:
				return labels.Accept;

			case DialogType.ERROR:
			case DialogType.INFO:
			case DialogType.SUCCESS:
			case DialogType.WARNING:
				return labels.Ok;
		}
	}

	private resolveCancel(): DialogButton | null {
		const cancel = this.config.actions?.cancel;

		if (typeof cancel === 'object') {
			return cancel;
		}

		const visible = cancel ?? (this.config.type === DialogType.FORM || this.config.type === DialogType.CONFIRM);

		return visible ? {} : null;
	}
}
