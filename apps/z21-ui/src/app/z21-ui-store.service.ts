/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Injectable, signal } from '@angular/core';
import { Z21ServerMessageName, type LocoState, type ServerToClient } from '@application-platform/z21-suite-protocol';
import type { Direction } from '@application-platform/z21-suite-shared';

/**
 * Stores and updates the state used by the Z21 UI.
 */
@Injectable({
	providedIn: 'root'
})
export class Z21UiStore {
	public readonly powerOn = signal(false);

	public readonly selectedAddr = signal(1845);
	public readonly draggingSpeed = signal(false);

	public readonly speedUi = signal(0);
	public readonly dir = signal<Direction>('FWD');
	public readonly functions = signal<Record<number, boolean>>({});

	public readonly turnoutAddr = signal(12);

	/**
	 * Update UI state from server-to-client message
	 * @param message - The server-to-client protocol message
	 */
	public updateFromServer(message: ServerToClient): void {
		switch (message.type) {
			case Z21ServerMessageName.TRACK_POWER:
				this.powerOn.set(message.payload.powerOn);
				break;

			case Z21ServerMessageName.LOCO_STATE:
				this.updateLocoState(message);
				break;

			case Z21ServerMessageName.TURNOUT_STATE:
			case Z21ServerMessageName.CV_NACK:
			case Z21ServerMessageName.CV_RESULT:
			case Z21ServerMessageName.SESSION_READY:
			case Z21ServerMessageName.FEEDBACK_CHANGED:
			case Z21ServerMessageName.LOCO_E_STOP:
			case Z21ServerMessageName.Z21_CODE:
			case Z21ServerMessageName.FIRMWARE_VERSION:
			case Z21ServerMessageName.HARDWARE_INFO:
			case Z21ServerMessageName.SYSTEM_STOP:
			case Z21ServerMessageName.X_BUS_VERSION:
			case Z21ServerMessageName.Z21_RX:
				break;
		}
	}

	private updateLocoState(message: LocoState): void {
		if (message.payload.addr !== this.selectedAddr() || this.draggingSpeed()) {
			return;
		}

		this.speedUi.set(this.step128ToUiSpeed(message.payload.speed));
		this.dir.set(message.payload.dir);
		this.functions.set(message.payload.fns);
	}

	private step128ToUiSpeed(step: number): number {
		return Math.max(0, Math.min(1, step / 126));
	}
}
