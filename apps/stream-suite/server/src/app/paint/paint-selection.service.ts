/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Paint } from '@application-platform/shared-paint';
import { PaintRecentSelectionRepository } from '@application-platform/stream-suite-paint-data-access';
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Subject } from 'rxjs';

import { PaintStateService } from './paint-state.service';

/**
 * Coordinates paint selections independently of their origin.
 */
@Injectable()
export class PaintSelectionService implements OnModuleDestroy {
	private readonly paintChanged = new Subject<Paint | undefined>();

	public readonly paintChanged$ = this.paintChanged.asObservable();

	constructor(
		private readonly paintStateService: PaintStateService,
		private readonly recentPaintRepository: PaintRecentSelectionRepository
	) {}

	/**
	 * Returns the currently selected paint.
	 *
	 * @returns The current paint or undefined.
	 */
	public getCurrentPaint(): Paint | undefined {
		return this.paintStateService.getCurrentPaint();
	}

	/**
	 * Selects a paint, updates the recent selection history
	 * and notifies subscribers.
	 *
	 * @param paint The paint to select.
	 */
	public select(paint: Paint): void {
		this.recentPaintRepository.select(paint.id);
		this.paintStateService.setCurrentPaint(paint);

		this.paintChanged.next(paint);
	}

	/**
	 * Clears the current paint selection.
	 */
	public clear(): void {
		this.paintStateService.clearCurrentPaint();

		this.paintChanged.next(undefined);
	}

	/**
	 * Completes the paint selection event stream.
	 */
	public onModuleDestroy(): void {
		this.paintChanged.complete();
	}
}
