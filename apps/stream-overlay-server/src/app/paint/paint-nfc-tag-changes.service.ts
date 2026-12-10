/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Subject } from 'rxjs';

/**
 * Notifies subscribers when persisted NFC tag associations
 * may have changed.
 */
@Injectable()
export class PaintNfcTagChangesService implements OnModuleDestroy {
	private readonly changed = new Subject<void>();

	public readonly changed$ = this.changed.asObservable();

	/**
	 * Notifies subscribers about a successful persistence operation.
	 */
	public notifyChanged(): void {
		this.changed.next();
	}

	/**
	 * Completes the change notification stream.
	 */
	public onModuleDestroy(): void {
		this.changed.complete();
	}
}
