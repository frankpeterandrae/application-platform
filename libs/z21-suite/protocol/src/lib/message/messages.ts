/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HARDWARE_TYPE_BY_ID, TurnoutState } from '@application-platform/z21-shared';

import { CLIENT_TO_SERVER_TYPES, Z21CommandName } from './command-name';
import type { ClientToServer, ServerToClient } from './message-types';
import { FeedbackSource } from './server';
import { SERVER_TO_CLIENT_TYPES, Z21ServerMessageName } from './server-message-name';

/**
 * Current protocol version used for client-server communication.
 */
export const PROTOCOL_VERSION = '1.0.0' as const;

type RecordValue = Record<string, unknown>;

/**
 * Validates client-to-server and server-to-client protocol messages.
 *
 * Checks message discriminators, required payload properties,
 * supported value types and applicable value ranges.
 *
 * Diagnostic datasets and events in Z21_RX messages are validated
 * as arrays without inspecting their individual entries.
 */
export class MessageValidator {
	private static readonly hardwareTypes: ReadonlySet<string> = new Set([...Object.values(HARDWARE_TYPE_BY_ID), 'UNKNOWN']);

	/**
	 * Checks whether a value declares a known client-to-server message type.
	 *
	 * @param message - Value to inspect.
	 * @returns True when the value declares a supported client-to-server type.
	 */
	public static isClientToServerMessage(message: unknown): message is ClientToServer {
		if (!this.isRecord(message)) {
			return false;
		}

		const type = message['type'];

		if (!this.isKnownType(type, CLIENT_TO_SERVER_TYPES)) {
			return false;
		}

		const payload = message['payload'];

		if (!this.isRecord(payload)) {
			return false;
		}

		switch (type) {
			case Z21CommandName.LOCO_DRIVE:
				return this.isLocoDrive(payload);

			case Z21CommandName.LOCO_E_STOP:
				return this.hasRequestId(payload) && this.isLocoAddress(payload['addr']);

			case Z21CommandName.LOCO_FUNCTION_SET:
				return (
					this.hasRequestId(payload) &&
					this.isLocoAddress(payload['addr']) &&
					this.isFunctionNumber(payload['fn']) &&
					typeof payload['on'] === 'boolean'
				);

			case Z21CommandName.LOCO_FUNCTION_TOGGLE:
				return this.hasRequestId(payload) && this.isLocoAddress(payload['addr']) && this.isFunctionNumber(payload['fn']);

			case Z21CommandName.LOCO_STOP_ALL:
				return this.hasRequestId(payload);

			case Z21CommandName.CV_READ:
				return this.hasRequestId(payload) && this.isCvAddress(payload['cvAddress']);

			case Z21CommandName.CV_WRITE:
				return this.hasRequestId(payload) && this.isCvAddress(payload['cvAddress']) && this.isByte(payload['cvValue']);

			case Z21CommandName.POM_CV_READ:
				return this.hasRequestId(payload) && this.isLocoAddress(payload['address']) && this.isCvAddress(payload['cvAddress']);

			case Z21CommandName.POM_CV_WRITE:
				return (
					this.hasRequestId(payload) &&
					this.isLocoAddress(payload['address']) &&
					this.isCvAddress(payload['cvAddress']) &&
					this.isByte(payload['cvValue'])
				);

			case Z21CommandName.SESSION_HELLO:
				return (
					this.hasRequestId(payload) &&
					typeof payload['protocolVersion'] === 'string' &&
					(payload['clientName'] === undefined || typeof payload['clientName'] === 'string')
				);

			case Z21CommandName.TURNOUT_SET:
				return this.isTurnoutSet(payload);

			case Z21CommandName.TRACK_POWER_SET:
				return this.hasRequestId(payload) && typeof payload['powerOn'] === 'boolean';
		}
	}

	/**
	 * Validates a server-to-client message and its payload.
	 *
	 * @param message - Value to inspect.
	 * @returns True when the value matches a supported server message.
	 */
	public static isServerToClientMessage(message: unknown): message is ServerToClient {
		if (!this.isRecord(message)) {
			return false;
		}

		const type = message['type'];

		if (!this.isKnownType(type, SERVER_TO_CLIENT_TYPES)) {
			return false;
		}

		const payload = message['payload'];

		if (!this.isRecord(payload)) {
			return false;
		}

		switch (type) {
			case Z21ServerMessageName.CV_RESULT:
				return this.hasRequestId(payload) && this.isCvAddress(payload['cvAddress']) && this.isByte(payload['cvValue']);

			case Z21ServerMessageName.CV_NACK:
				return this.hasRequestId(payload) && typeof payload['error'] === 'string';

			case Z21ServerMessageName.SESSION_READY:
				return this.isSessionReady(payload);

			case Z21ServerMessageName.LOCO_E_STOP:
				return this.isLocoAddress(payload['addr']);

			case Z21ServerMessageName.LOCO_STATE:
				return this.isLocoState(payload);

			case Z21ServerMessageName.SYSTEM_STOP:
				// No additional payload properties are required.
				return true;

			case Z21ServerMessageName.TURNOUT_STATE:
				return this.isTurnoutState(payload);

			case Z21ServerMessageName.FEEDBACK_CHANGED:
				return this.isFeedbackChanged(payload);
			case Z21ServerMessageName.TRACK_POWER:
				return this.isTrackPower(payload);

			case Z21ServerMessageName.FIRMWARE_VERSION:
				return this.isFirmwareVersion(payload);

			case Z21ServerMessageName.HARDWARE_INFO:
				return this.isHardwareInfo(payload);

			case Z21ServerMessageName.X_BUS_VERSION:
				return this.isXBusVersion(payload);

			case Z21ServerMessageName.Z21_CODE:
				return this.isByte(payload['code']);

			case Z21ServerMessageName.Z21_RX:
				return this.isZ21Rx(payload);
		}
	}

	private static isSessionReady(payload: RecordValue): boolean {
		return (
			typeof payload['requestId'] === 'string' &&
			typeof payload['protocolVersion'] === 'string' &&
			(payload['serverTime'] === undefined || typeof payload['serverTime'] === 'string')
		);
	}

	private static isLocoDrive(payload: RecordValue): boolean {
		return (
			this.hasRequestId(payload) &&
			this.isLocoAddress(payload['addr']) &&
			this.isIntegerInRange(payload['speedStep'], 0, 126) &&
			this.isDirection(payload['dir']) &&
			(payload['steps'] === undefined || payload['steps'] === 14 || payload['steps'] === 28 || payload['steps'] === 128)
		);
	}

	private static isTurnoutSet(payload: RecordValue): boolean {
		return (
			this.hasRequestId(payload) &&
			this.isTurnoutAddress(payload['addr']) &&
			(payload['state'] === TurnoutState.STRAIGHT || payload['state'] === TurnoutState.DIVERGING) &&
			(payload['pulseMs'] === undefined || this.isIntegerInRange(payload['pulseMs'], 0, 60_000))
		);
	}

	private static isTurnoutState(payload: RecordValue): boolean {
		const state = payload['state'];

		return (
			this.isTurnoutAddress(payload['addr']) &&
			(state === TurnoutState.STRAIGHT || state === TurnoutState.DIVERGING || state === TurnoutState.UNKNOWN)
		);
	}

	private static isFeedbackChanged(payload: RecordValue): boolean {
		const source = payload['source'];
		const value = payload['value'];

		return (
			(source === FeedbackSource.RBUS || source === FeedbackSource.CAN || source === FeedbackSource.LOCONET) &&
			this.isIntegerInRange(payload['addr'], 0, Number.MAX_SAFE_INTEGER) &&
			(value === 0 || value === 1)
		);
	}

	private static isTurnoutAddress(value: unknown): boolean {
		return this.isIntegerInRange(value, 0, 16383);
	}

	private static hasRequestId(payload: RecordValue): boolean {
		return typeof payload['requestId'] === 'string' && payload['requestId'].length > 0;
	}

	private static isLocoAddress(value: unknown): boolean {
		return this.isIntegerInRange(value, 1, 9999);
	}

	private static isCvAddress(value: unknown): boolean {
		return this.isIntegerInRange(value, 1, 1024);
	}

	private static isFunctionNumber(value: unknown): boolean {
		return this.isIntegerInRange(value, 0, 31);
	}

	private static isByte(value: unknown): boolean {
		return this.isIntegerInRange(value, 0, 255);
	}

	private static isDirection(value: unknown): boolean {
		return value === 'FWD' || value === 'REV';
	}

	private static isIntegerInRange(value: unknown, min: number, max: number): boolean {
		return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
	}

	private static isRecord(value: unknown): value is RecordValue {
		return typeof value === 'object' && value !== null && !Array.isArray(value);
	}

	private static isKnownType<T extends Record<string, true>>(type: unknown, knownTypes: T): type is keyof T & string {
		return typeof type === 'string' && Object.hasOwn(knownTypes, type);
	}

	private static isLocoState(payload: RecordValue): boolean {
		return (
			this.isLocoAddress(payload['addr']) &&
			Number.isFinite(payload['speed']) &&
			this.isDirection(payload['dir']) &&
			this.isFunctionMap(payload['fns']) &&
			typeof payload['estop'] === 'boolean'
		);
	}

	private static isFunctionMap(value: unknown): boolean {
		if (!this.isRecord(value)) {
			return false;
		}

		return Object.entries(value).every(([key, active]) => {
			const fn = Number(key);

			return String(fn) === key && this.isFunctionNumber(fn) && typeof active === 'boolean';
		});
	}

	private static isTrackPower(payload: RecordValue): boolean {
		return (
			typeof payload['powerOn'] === 'boolean' &&
			typeof payload['emergencyStop'] === 'boolean' &&
			typeof payload['programmingMode'] === 'boolean' &&
			typeof payload['shortCircuit'] === 'boolean'
		);
	}

	private static isFirmwareVersion(payload: RecordValue): boolean {
		return this.isIntegerInRange(payload['major'], 0, 999_999) && this.isIntegerInRange(payload['minor'], 0, 99);
	}

	private static isHardwareInfo(payload: RecordValue): boolean {
		const hardwareType = payload['hardwareType'];

		return typeof hardwareType === 'string' && this.hardwareTypes.has(hardwareType);
	}

	private static isXBusVersion(payload: RecordValue): boolean {
		const version = payload['version'];

		return (
			this.isByte(payload['cmdsId']) &&
			typeof version === 'string' &&
			(version === 'Unknown' || /^V?(?:\d|1[0-5])\.(?:\d|1[0-5])$/.test(version))
		);
	}

	private static isZ21Rx(payload: RecordValue): boolean {
		const rawHex = payload['rawHex'];

		if (typeof rawHex !== 'string' || !Array.isArray(payload['datasets']) || !Array.isArray(payload['events'])) {
			return false;
		}

		const hex = rawHex.endsWith('…') ? rawHex.slice(0, -1) : rawHex;

		return hex.length % 2 === 0 && /^[0-9a-f]+$/i.test(hex);
	}
}
