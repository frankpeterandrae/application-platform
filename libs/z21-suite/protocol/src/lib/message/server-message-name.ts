/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ServerToClient } from './message-types';

/**
 * Message names sent by the Z21 server to connected clients.
 */
export const Z21ServerMessageName = {
	FEEDBACK_CHANGED: 'feedback.message.changed',
	LOCO_E_STOP: 'loco.message.eStop',
	LOCO_STATE: 'loco.message.state',
	CV_NACK: 'programming.replay.cv.nack',
	CV_RESULT: 'programming.replay.cv.result',
	SESSION_READY: 'server.replay.session.ready',
	TURNOUT_STATE: 'switching.message.turnout.state',
	FIRMWARE_VERSION: 'system.message.firmware.version',
	HARDWARE_INFO: 'system.message.hardware.info',
	SYSTEM_STOP: 'system.message.stop',
	TRACK_POWER: 'system.message.trackpower',
	X_BUS_VERSION: 'system.message.x.bus.version',
	Z21_CODE: 'system.message.z21.code',
	Z21_RX: 'system.message.z21.rx'
} as const satisfies Record<string, ServerToClient['type']>;

export type Z21ServerMessageName = (typeof Z21ServerMessageName)[keyof typeof Z21ServerMessageName];

/**
 * Runtime lookup of supported server-to-client message types.
 *
 * Ensures that every ServerToClient discriminator is represented.
 */
export const SERVER_TO_CLIENT_TYPES = Object.fromEntries(
	Object.values(Z21ServerMessageName).map((name) => [name, true] as const)
) as Readonly<Record<Z21ServerMessageName, true>> satisfies Record<ServerToClient['type'], true>;
