/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ClientToServer } from './message-types';

/**
 * Command names accepted by the Z21 server.
 */
export const Z21CommandName = {
	LOCO_DRIVE: 'loco.command.drive',
	LOCO_E_STOP: 'loco.command.eStop',
	LOCO_FUNCTION_SET: 'loco.command.function.set',
	LOCO_FUNCTION_TOGGLE: 'loco.command.function.toggle',
	LOCO_STOP_ALL: 'loco.command.stop.all',
	CV_READ: 'programming.command.cv.read',
	CV_WRITE: 'programming.command.cv.write',
	POM_CV_READ: 'programming.command.pom.cv.read',
	POM_CV_WRITE: 'programming.command.pom.cv.write',
	SESSION_HELLO: 'server.command.session.hello',
	TURNOUT_SET: 'switching.command.turnout.set',
	TRACK_POWER_SET: 'system.command.trackpower.set'
} as const satisfies Record<string, ClientToServer['type']>;

export type Z21CommandName = (typeof Z21CommandName)[keyof typeof Z21CommandName];

/**
 * Runtime lookup of supported client-to-server message types.
 *
 * Ensures that every ClientToServer discriminator is represented.
 */
export const CLIENT_TO_SERVER_TYPES = Object.fromEntries(Object.values(Z21CommandName).map((name) => [name, true] as const)) as Readonly<
	Record<Z21CommandName, true>
> satisfies Record<ClientToServer['type'], true>;
