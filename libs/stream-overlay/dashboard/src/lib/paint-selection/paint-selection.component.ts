/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { PaintId } from '@application-platform/paint';
import { PaintSelector, PaintSelectorSlot } from '@application-platform/paint-selector';
import { IconDefinition, NotificationService } from '@application-platform/shared/ui-theme';
import { PaintSwatchComponent, Scopes } from '@application-platform/shared-ui';
import { NfcTagService, PaintService } from '@application-platform/stream-overlay-data-access';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { provideTranslocoScope, translateSignal, TranslocoService } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import { catchError, combineLatest, EMPTY, forkJoin, startWith, switchMap, take } from 'rxjs';

import { DashboardContainerComponent } from '../dashboard-container/dashboard-container.component';
import { i18nTextModules } from '../i18n/i18n';

/**
 * Provides the paint selection interface for the stream overlay dashboard.
 *
 * The component loads brands, paints and recent paint selections, delegates
 * slot generation and navigation to PaintSelector and sends selected paints
 * through PaintService.
 */
@Component({
	selector: 'stream-dashboard-root',
	standalone: true,
	templateUrl: './paint-selection.component.html',
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	imports: [DashboardContainerComponent, PaintSwatchComponent, FastSvgComponent],
	styleUrl: './paint-selection.component.scss'
})
export class PaintSelectionComponent {
	protected readonly IconDefinition = IconDefinition;
	protected readonly titleLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintSelection.lbl.Title);
	protected readonly introLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintSelection.lbl.Intro);
	protected readonly nfcAssignedLabel = translateSignal(i18nTextModules['stream-overlay-dashboard'].PaintEditor.lbl.NfcAssigned);

	private readonly paintApiService = inject(PaintApiService);
	private readonly paintService = inject(PaintService);
	private readonly router = inject(Router);
	private readonly notificationService = inject(NotificationService);
	private readonly translocoService = inject(TranslocoService);
	private readonly destroyRef = inject(DestroyRef);
	private readonly nfcTagService = inject(NfcTagService);

	private selector?: PaintSelector;

	protected readonly slots = signal<PaintSelectorSlot[]>([]);
	protected hasNfcTags(paintId: PaintId): boolean {
		return this.nfcTagService.hasTags(paintId) === true;
	}

	constructor() {
		const catalog = forkJoin({
			brands: this.paintApiService.getBrands(),
			paints: this.paintApiService.getPaints()
		});
		const recent = this.paintService.paintChanged$.pipe(
			startWith(undefined),
			switchMap(() =>
				this.paintApiService.getRecentPaints().pipe(
					catchError(() => {
						this.showLoadError();
						return EMPTY;
					})
				)
			)
		);
		combineLatest([catalog, recent])
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: ([{ brands, paints }, recentPaintIds]) => {
					if (this.selector) {
						this.selector.updateRecentPaints(recentPaintIds);
					} else {
						this.selector = new PaintSelector({
							brands,
							paints: [...paints].sort((a, b) => a.sku.localeCompare(b.sku)),
							recentPaintIds
						});
					}
					this.updateSlots();
				},
				error: () => this.showLoadError()
			});
	}

	/**
	 * Handles a button press in the paint selector grid.
	 *
	 * @param index The pressed slot index.
	 */
	protected press(index: number): void {
		if (!this.selector) {
			return;
		}

		const action = this.selector.press(index);

		switch (action.type) {
			case 'paint-selected':
				this.paintService.selectPaint(action.paint);

				break;

			case 'home':
				void this.router.navigate(['/dashboard']);
				break;

			case 'none':
				break;

			case 'clear':
				this.paintService.clearPaint();
				break;
		}

		this.updateSlots();
	}

	private updateSlots(): void {
		this.slots.set(this.selector?.slots ?? []);
	}

	/**
	 * Displays a localized error notification when the paint catalog
	 * could not be loaded.
	 */
	private showLoadError(): void {
		this.translocoService
			.selectTranslate<string>(
				i18nTextModules['stream-overlay-dashboard'].PaintSelection.msg.LoadFailed,
				{},
				{ scope: Scopes.STREAM_DASHBOARD }
			)
			.pipe(take(1), takeUntilDestroyed(this.destroyRef))
			.subscribe((message) => {
				this.notificationService.error(message);
			});
	}
}
