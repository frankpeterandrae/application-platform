/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Z21ServerMessageName, type LocoState, type SystemTrackPower } from '@application-platform/z21-suite-protocol';
import { beforeEach, describe, expect, it } from 'vitest';

import { Z21UiStore } from './z21-ui-store.service';

describe('Z21UiStore', () => {
	let store: Z21UiStore;

	function createLocoState(overrides: Partial<LocoState['payload']> = {}): LocoState {
		return {
			type: Z21ServerMessageName.LOCO_STATE,
			payload: {
				addr: store.selectedAddr(),
				speed: 0,
				dir: 'FWD',
				fns: {},
				estop: false,
				...overrides
			}
		};
	}

	beforeEach(() => {
		store = new Z21UiStore();
	});

	it('updates track power state', () => {
		const powerOnMessage = {
			type: Z21ServerMessageName.TRACK_POWER,
			payload: {
				powerOn: true,
				shortCircuit: false,
				emergencyStop: false,
				programmingMode: false
			}
		} satisfies SystemTrackPower;

		store.updateFromServer(powerOnMessage);

		expect(store.powerOn()).toBe(true);
	});

	it('updates the selected locomotive state', () => {
		const message = createLocoState({
			speed: 63,
			dir: 'REV',
			fns: {
				0: true,
				3: false
			}
		});

		store.updateFromServer(message);

		expect(store.speedUi()).toBeCloseTo(0.5);
		expect(store.dir()).toBe('REV');
		expect(store.functions()).toEqual({
			0: true,
			3: false
		});
	});

	it('ignores locomotive state for another address', () => {
		const message = createLocoState({
			addr: 9999,
			speed: 126,
			dir: 'REV',
			fns: { 1: true }
		});

		store.updateFromServer(message);

		expect(store.speedUi()).toBe(0);
		expect(store.dir()).toBe('FWD');
		expect(store.functions()).toEqual({});
	});

	it('ignores locomotive state while the speed control is being dragged', () => {
		store.draggingSpeed.set(true);
		store.speedUi.set(0.25);

		const message = createLocoState({
			speed: 100,
			dir: 'REV',
			fns: { 2: true }
		});

		store.updateFromServer(message);

		expect(store.speedUi()).toBe(0.25);
		expect(store.dir()).toBe('FWD');
		expect(store.functions()).toEqual({});
	});

	it.each([
		[0, 0],
		[63, 0.5],
		[126, 1],
		[200, 1],
		[-10, 0]
	])('maps speed step %i to UI speed %f', (speed, expected) => {
		store.updateFromServer(createLocoState({ speed }));

		expect(store.speedUi()).toBeCloseTo(expected);
	});

	it('replaces the locomotive function state', () => {
		store.updateFromServer(
			createLocoState({
				fns: { 1: true }
			})
		);

		store.updateFromServer(
			createLocoState({
				fns: { 2: false }
			})
		);

		expect(store.functions()).toEqual({
			2: false
		});
	});

	it.each([true, false])('updates track power to %s', (powerOn) => {
		store.powerOn.set(!powerOn);

		const message = {
			type: Z21ServerMessageName.TRACK_POWER,
			payload: {
				powerOn,
				shortCircuit: false,
				emergencyStop: false,
				programmingMode: false
			}
		} satisfies SystemTrackPower;

		store.updateFromServer(message);

		expect(store.powerOn()).toBe(powerOn);
	});
});
