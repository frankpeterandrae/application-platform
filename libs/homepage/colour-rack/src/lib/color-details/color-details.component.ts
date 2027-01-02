/*
 * Copyright (c) 2024-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { BaseComponent, LOGGER_SOURCE, Scopes } from '@application-platform/shared-angular';
import { DIALOG_HUB_DATA, PaintSwatchComponent } from '@application-platform/shared-ui-theme';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';
import { ColorType } from '../models/color-type.enum';
import type { RackColor } from '../models/color.model';

/** Displays the details of a selected color. */
@Component({
	selector: 'fpa-color-details',
	imports: [PaintSwatchComponent],
	templateUrl: './color-details.component.html',
	styleUrl: './color-details.component.scss',
	providers: [{ provide: LOGGER_SOURCE, useValue: 'ColorDetailsComponent' }, provideTranslocoScope(Scopes.COLOUR_RACK)]
})
export class ColorDetailsComponent extends BaseComponent {
	protected readonly color = inject<RackColor>(DIALOG_HUB_DATA);

	protected readonly skuLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.SKU);
	protected readonly alternativeNamesLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.AlternativeNames);
	protected readonly typeLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Type);
	protected readonly waveLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Wave);
	protected readonly barcodeLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Barcode);
	protected readonly positionLabel = translateSignal(i18nTextModules['colour-rack'].ColorDetails.lbl.Position);

	protected colorType(): string {
		const types = this.color.type.split('-');

		if (!types.every((type) => type in ColorType)) {
			return 'Unknown';
		}

		return types.map((type) => ColorType[type as keyof typeof ColorType]).join('-');
	}
}
