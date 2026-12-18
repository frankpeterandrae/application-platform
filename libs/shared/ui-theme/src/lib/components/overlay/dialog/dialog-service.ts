/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type OverlayConfig, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { type ComponentType, ComponentPortal } from '@angular/cdk/portal';
import { inject, Injectable, Injector } from '@angular/core';

import type { DialogConfigModel } from '../../../model';

import { DIALOG_DATA } from './dialog-tokens';

/**
 * Service to manage dialog operations.
 */
@Injectable({
	providedIn: 'root'
})
export class DialogService {
	private readonly overlay = inject(Overlay);
	private readonly injector = inject(Injector);

	/**
	 * Opens a dialog with the specified component and data.
	 * @param component - The component to be displayed in the dialog.
	 * @param data - The configuration data for the dialog.
	 * @returns {OverlayRef} The reference to the created overlay.
	 */
	public open<C = unknown, T = unknown>(component: ComponentType<C>, data: DialogConfigModel<T>): OverlayRef {
		const config: OverlayConfig = {
			hasBackdrop: true,
			backdropClass: 'dark-backdrop',
			panelClass: 'dialog-panel',
			positionStrategy: this.overlay.position().global().centerHorizontally().centerVertically(),
			width: data.settings.width ?? '50vw',
			maxWidth: data.settings.maxWidth ?? '90vw',
			maxHeight: data.settings.maxHeight ?? '90dvh'
		};

		const overlayRef = this.overlay.create(config);

		const customInjector = Injector.create({
			providers: [
				{
					provide: DIALOG_DATA,
					useValue: data
				},
				{
					provide: OverlayRef,
					useValue: overlayRef
				}
			],
			parent: this.injector
		});

		const componentPortal = new ComponentPortal(component, null, customInjector);

		overlayRef.attach(componentPortal);

		if (data.settings.closeOnBackdrop !== false) {
			overlayRef.backdropClick().subscribe(() => {
				data.settings.onClose?.();
				overlayRef.dispose();
			});
		}

		return overlayRef;
	}
}
