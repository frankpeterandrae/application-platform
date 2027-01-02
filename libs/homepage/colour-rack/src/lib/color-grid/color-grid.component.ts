/*
 * Copyright (c) 2024-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, DestroyRef, inject, input } from '@angular/core';
import { DialogHubService, type DialogRef, DialogType, PaintSwatchComponent } from '@application-platform/shared-ui-theme';

import { ColorDetailsComponent } from '../color-details/color-details.component';
import type { RackColor } from '../models/color.model';

/** Displays the current page of paints and opens paint details. */
@Component({
	selector: 'fpa-color-grid',
	imports: [PaintSwatchComponent],
	templateUrl: './color-grid.component.html',
	styleUrl: './color-grid.component.scss'
})
export class ColorGridComponent {
	private readonly dialogHub = inject(DialogHubService);

	private detailsDialog?: DialogRef;

	public readonly colors = input.required<readonly RackColor[]>();

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			this.detailsDialog?.close();
		});
	}

	/**
	 * Opens the details of the selected paint.
	 */
	protected openDetails(color: RackColor): void {
		this.detailsDialog?.close();

		this.detailsDialog = this.dialogHub.open<RackColor>({
			type: DialogType.INFO,
			title: color.name,
			content: ColorDetailsComponent,
			data: color,
			width: '48rem'
		});
	}
}
