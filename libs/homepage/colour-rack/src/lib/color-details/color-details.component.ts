/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { CdkTrapFocus } from '@angular/cdk/a11y';
import { OverlayRef } from '@angular/cdk/overlay';
import { Component, inject } from '@angular/core';
import { BaseComponent, LOGGER_SOURCE, Scopes } from '@application-platform/shared-angular';
import { type DialogConfigModel, DIALOG_DATA, DialogComponent, PaintSwatchComponent } from '@application-platform/shared-ui-theme';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';
import { ColorType } from '../models/color-type.enum';
import type { RackColor } from '../models/color.model';

/** Displays the details of a selected color. */
@Component({
	selector: 'fpa-color-details',
	imports: [CdkTrapFocus, DialogComponent, PaintSwatchComponent],
	host: { '(keydown.escape)': 'close()' },
	templateUrl: './color-details.component.html',
	styleUrl: './color-details.component.scss',
	providers: [{ provide: LOGGER_SOURCE, useValue: 'ColorDetailsComponent' }, provideTranslocoScope(Scopes.COLOUR_RACK)]
})
export class ColorDetailsComponent extends BaseComponent {
	protected readonly skuLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.SKU);
	protected readonly alternativeNamesLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.AlternativeNames);
	protected readonly typeLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Type);
	protected readonly waveLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Wave);
	protected readonly barcodeLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Barcode);
	protected readonly positionLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Position);

	private readonly overlayRef = inject(OverlayRef);
	public readonly data = inject<DialogConfigModel<RackColor>>(DIALOG_DATA);

	protected close(): void {
		this.overlayRef.dispose();
	}

	protected colorType(): string {
		const types = this.data.componentData?.type.split('-');

		if (!types?.every((type) => type in ColorType)) {
			return 'Unknown';
		}

		return types.map((type) => ColorType[type as keyof typeof ColorType]).join('-');
	}
}
