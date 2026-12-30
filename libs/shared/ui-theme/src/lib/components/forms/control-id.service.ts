/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { APP_ID, inject, Injectable } from '@angular/core';

/**
 * Generates unique IDs for form controls within an Angular application.
 */
@Injectable({
	providedIn: 'root'
})
export class ControlIdService {
	private readonly appId = inject(APP_ID);
	private nextId = 0;

	/**
	 * Generates a unique ID for a form control.
	 *
	 * @param prefix The prefix identifying the control type.
	 * @returns A unique form control ID.
	 */
	public generateId(prefix: string): string {
		return `${this.appId}-${prefix}-${this.nextId++}`;
	}
}
