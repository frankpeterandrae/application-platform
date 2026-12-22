/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { CdkTrapFocus } from '@angular/cdk/a11y';
import { OverlayRef } from '@angular/cdk/overlay';
import { Component, inject, input } from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { ButtonColorDefinition, IconDefinition } from '../../../enums';
import { i18nTextModules } from '../../../i18n/i18n';
import { DialogConfigModel, DialogType } from '../../../model';
import { ButtonComponent } from '../../actions/button/button.component';

import { DIALOG_DATA } from './dialog-tokens';

let nextDialogId = 0;

/**
 * Renders a dialog inside an Angular CDK overlay.
 */
@Component({
	selector: 'theme-dialog',
	imports: [ButtonComponent, CdkTrapFocus],
	providers: [provideTranslocoScope(Scopes.THEME)],
	templateUrl: './dialog.component.html',
	styleUrls: ['./dialog.component.scss'],
	host: {
		class: 'fpa-block fpa-width-100',
		'(keydown.escape)': '$event.stopPropagation(); close()'
	}
})
export class DialogComponent {
	private readonly overlayRef = inject(OverlayRef);

	public readonly darkSurface = input(false);

	public readonly data = inject<DialogConfigModel<unknown>>(DIALOG_DATA);

	protected readonly titleId = `theme-dialog-title-${nextDialogId++}`;

	protected readonly acceptLabel = translateSignal(i18nTextModules['shared-ui-theme'].Dialog.lbl.Accept);

	protected readonly declineLabel = translateSignal(i18nTextModules['shared-ui-theme'].Dialog.lbl.Decline);

	protected readonly closeLabel = translateSignal(i18nTextModules['shared-ui-theme'].Dialog.lbl.Close);

	protected accept(): void {
		this.data.settings.onAccept?.();
		this.overlayRef.dispose();
	}

	protected decline(): void {
		this.data.settings.onDecline?.();
		this.overlayRef.dispose();
	}

	protected close(): void {
		this.data.settings.onClose?.();
		this.overlayRef.dispose();
	}

	protected readonly ButtonColorDefinition = ButtonColorDefinition;
	protected readonly IconDefinition = IconDefinition;
	protected readonly DialogType = DialogType;
}
