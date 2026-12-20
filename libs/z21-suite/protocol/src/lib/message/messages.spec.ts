/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HARDWARE_TYPE_BY_ID, TurnoutState, Z21EventName } from '@application-platform/z21-shared';
import { expectTypeOf } from 'vitest';

import { CLIENT_TO_SERVER_TYPES, Z21CommandName } from './command-name';
import type { ClientToServer, ServerToClient } from './message-types';
import { MessageValidator, PROTOCOL_VERSION } from './messages';
import type {
	CvNack,
	CvResult,
	FeedbackChanged,
	LocoEStopEvent,
	LocoState,
	SessionReady,
	SystemCode,
	SystemFirmwareVersion,
	SystemHardwareInfo,
	SystemTrackPower,
	SystemVersion,
	TurnoutStateMessage,
	Z21Rx
} from './server';
import { SERVER_TO_CLIENT_TYPES, Z21ServerMessageName } from './server-message-name';

describe('MessageValidator', () => {
	describe('isClientToServerMessage', () => {
		const validMessages = [
			{
				type: 'loco.command.drive',
				payload: {
					requestId: 'req-1',
					addr: 1845,
					speedStep: 47,
					dir: 'FWD',
					steps: 128
				}
			},
			{
				type: 'loco.command.eStop',
				payload: {
					requestId: 'req-1',
					addr: 1845
				}
			},
			{
				type: 'loco.command.function.set',
				payload: {
					requestId: 'req-1',
					addr: 1845,
					fn: 3,
					on: true
				}
			},
			{
				type: 'loco.command.function.toggle',
				payload: {
					requestId: 'req-1',
					addr: 1845,
					fn: 3
				}
			},
			{
				type: 'loco.command.stop.all',
				payload: {
					requestId: 'req-1'
				}
			},
			{
				type: 'programming.command.cv.read',
				payload: {
					requestId: 'req-1',
					cvAddress: 29
				}
			},
			{
				type: 'programming.command.cv.write',
				payload: {
					requestId: 'req-1',
					cvAddress: 29,
					cvValue: 42
				}
			},
			{
				type: 'programming.command.pom.cv.read',
				payload: {
					requestId: 'req-1',
					address: 1845,
					cvAddress: 29
				}
			},
			{
				type: 'programming.command.pom.cv.write',
				payload: {
					requestId: 'req-1',
					address: 1845,
					cvAddress: 29,
					cvValue: 42
				}
			},
			{
				type: 'server.command.session.hello',
				payload: {
					requestId: 'req-1',
					protocolVersion: '1.0.0',
					clientName: 'ui'
				}
			},
			{
				type: 'switching.command.turnout.set',
				payload: {
					requestId: 'req-1',
					addr: 12,
					state: 'STRAIGHT',
					pulseMs: 200
				}
			},
			{
				type: 'system.command.trackpower.set',
				payload: {
					requestId: 'req-1',
					powerOn: true
				}
			}
		] as const;

		it('should match all client command types', () => {
			expectTypeOf<Z21CommandName>().toEqualTypeOf<ClientToServer['type']>();

			expectTypeOf<keyof typeof CLIENT_TO_SERVER_TYPES>().toEqualTypeOf<ClientToServer['type']>();
		});

		it('should contain unique command names', () => {
			const names = Object.values(Z21CommandName);

			expect(new Set(names).size).toBe(names.length);
		});

		it('should cover every registered command with a valid message', () => {
			const messageTypes = new Set(validMessages.map(({ type }) => type));
			const registeredTypes = new Set(Object.keys(CLIENT_TO_SERVER_TYPES));

			expect(messageTypes).toEqual(registeredTypes);
		});

		it.each(validMessages)('accepts valid client message $type', (message) => {
			expect(MessageValidator.isClientToServerMessage(message)).toBe(true);
		});

		it.each([
			null,
			undefined,
			42,
			'message',
			true,
			[],
			{},
			{ payload: {} },
			{ type: null },
			{ type: undefined },
			{ type: 42 },
			{ type: '' },
			{ type: 'unknown.message' },
			{
				type: 'loco.command.drive',
				payload: null
			}
		])('rejects invalid value %p', (value) => {
			expect(MessageValidator.isClientToServerMessage(value)).toBe(false);
		});

		it('rejects known server-to-client message types', () => {
			for (const type of Object.keys(SERVER_TO_CLIENT_TYPES)) {
				expect(MessageValidator.isClientToServerMessage({ type })).toBe(false);
			}
		});

		it.each(['', undefined, 42])('rejects invalid requestId %p', (requestId) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.stop.all',
					payload: {
						requestId
					}
				})
			).toBe(false);
		});

		it.each([
			[0, false],
			[1, true],
			[9999, true],
			[10000, false],
			[1.5, false]
		])('validates locomotive address %p', (addr, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.eStop',
					payload: {
						requestId: 'req-1',
						addr
					}
				})
			).toBe(expected);
		});

		it.each([
			[-1, false],
			[0, true],
			[126, true],
			[127, false],
			[1.5, false]
		])('validates speedStep %p', (speedStep, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.drive',
					payload: {
						requestId: 'req-1',
						addr: 1845,
						speedStep,
						dir: 'FWD'
					}
				})
			).toBe(expected);
		});

		it.each([
			['FWD', true],
			['REV', true],
			['LEFT', false],
			[1, false]
		])('validates direction %p', (dir, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.drive',
					payload: {
						requestId: 'req-1',
						addr: 1845,
						speedStep: 42,
						dir
					}
				})
			).toBe(expected);
		});

		it.each([
			[undefined, true],
			[14, true],
			[28, true],
			[128, true],
			[27, false]
		])('validates speed steps mode %p', (steps, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.drive',
					payload: {
						requestId: 'req-1',
						addr: 1845,
						speedStep: 42,
						dir: 'FWD',
						steps
					}
				})
			).toBe(expected);
		});

		it.each([
			[-1, false],
			[0, true],
			[31, true],
			[32, false],
			[1.5, false]
		])('validates function number %p', (fn, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.function.set',
					payload: {
						requestId: 'req-1',
						addr: 1845,
						fn,
						on: true
					}
				})
			).toBe(expected);
		});

		it('rejects non-boolean function state', () => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.function.set',
					payload: {
						requestId: 'req-1',
						addr: 1845,
						fn: 3,
						on: 1
					}
				})
			).toBe(false);
		});

		it.each([
			[0, false],
			[1, true],
			[1024, true],
			[1025, false],
			[1.5, false]
		])('validates CV address %p', (cvAddress, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'programming.command.cv.read',
					payload: {
						requestId: 'req-1',
						cvAddress
					}
				})
			).toBe(expected);
		});

		it.each([
			[-1, false],
			[0, true],
			[255, true],
			[256, false],
			[1.5, false]
		])('validates CV value %p', (cvValue, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'programming.command.cv.write',
					payload: {
						requestId: 'req-1',
						cvAddress: 29,
						cvValue
					}
				})
			).toBe(expected);
		});

		it.each([
			[-1, false],
			[0, true],
			[16383, true],
			[16384, false],
			[1.5, false]
		])('validates turnout address %p', (addr, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'switching.command.turnout.set',
					payload: {
						requestId: 'req-1',
						addr,
						state: 'STRAIGHT'
					}
				})
			).toBe(expected);
		});

		it.each([
			['STRAIGHT', true],
			['DIVERGING', true],
			['UNKNOWN', false]
		])('validates turnout state %p', (state, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'switching.command.turnout.set',
					payload: {
						requestId: 'req-1',
						addr: 12,
						state
					}
				})
			).toBe(expected);
		});

		it.each([
			[undefined, true],
			[0, true],
			[60_000, true],
			[-1, false],
			[60_001, false],
			[1.5, false]
		])('validates turnout pulse %p', (pulseMs, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'switching.command.turnout.set',
					payload: {
						requestId: 'req-1',
						addr: 12,
						state: 'STRAIGHT',
						pulseMs
					}
				})
			).toBe(expected);
		});

		it.each([
			[undefined, true],
			['ui', true],
			[42, false]
		])('validates optional clientName %p', (clientName, expected) => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'server.command.session.hello',
					payload: {
						requestId: 'req-1',
						protocolVersion: '1.0.0',
						clientName
					}
				})
			).toBe(expected);
		});

		it('rejects invalid protocol version', () => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'server.command.session.hello',
					payload: {
						requestId: 'req-1',
						protocolVersion: 1
					}
				})
			).toBe(false);
		});

		it('rejects invalid track power state', () => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'system.command.trackpower.set',
					payload: {
						requestId: 'req-1',
						powerOn: 1
					}
				})
			).toBe(false);
		});

		it('rejects the legacy speed property', () => {
			expect(
				MessageValidator.isClientToServerMessage({
					type: 'loco.command.drive',
					payload: {
						requestId: 'req-1',
						addr: 1845,
						speed: 47,
						dir: 'FWD'
					}
				})
			).toBe(false);
		});
	});

	describe('isServerToClientMessage', () => {
		it('should match all server message types', () => {
			expectTypeOf<Z21ServerMessageName>().toEqualTypeOf<ServerToClient['type']>();

			expectTypeOf<keyof typeof SERVER_TO_CLIENT_TYPES>().toEqualTypeOf<ServerToClient['type']>();
		});

		it('should contain unique server message names', () => {
			const names = Object.values(Z21ServerMessageName);

			expect(new Set(names).size).toBe(names.length);
		});

		it('should preserve the server message names of protocol 1.0.0', () => {
			expect(Z21ServerMessageName).toEqual({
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
			});
		});

		it.each(Object.values(Z21ServerMessageName))('rejects server message %s without a payload', (type) => {
			expect(MessageValidator.isServerToClientMessage({ type })).toBe(false);
		});

		it.each([null, undefined, 42, 'payload', true, []])('rejects invalid server message payload %p', (payload) => {
			expect(
				MessageValidator.isServerToClientMessage({
					type: Z21ServerMessageName.SYSTEM_STOP,
					payload
				})
			).toBe(false);
		});

		it('rejects known client-to-server message types', () => {
			for (const type of Object.keys(CLIENT_TO_SERVER_TYPES)) {
				expect(MessageValidator.isServerToClientMessage({ type })).toBe(false);
			}
		});

		it.each([
			null,
			undefined,
			42,
			'message',
			true,
			[],
			{},
			{ payload: {} },
			{ type: null },
			{ type: undefined },
			{ type: 42 },
			{ type: '' },
			{ type: 'unknown.message' }
		])('rejects invalid value %p', (value) => {
			expect(MessageValidator.isServerToClientMessage(value)).toBe(false);
		});
	});
});

describe('CV_RESULT', () => {
	const message = {
		type: Z21ServerMessageName.CV_RESULT,
		payload: {
			requestId: 'req-1',
			cvAddress: 29,
			cvValue: 7
		}
	} satisfies CvResult;

	it.each([
		[1, 0],
		[29, 7],
		[1024, 255]
	])('accepts CV address %i with value %i', (cvAddress, cvValue) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, cvAddress, cvValue }
			})
		).toBe(true);
	});

	it.each([undefined, null, 42, ''])('rejects invalid request ID %p', (requestId) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, requestId }
			})
		).toBe(false);
	});

	it.each([undefined, null, 0, 1025, 1.5, '29'])('rejects invalid CV address %p', (cvAddress) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, cvAddress }
			})
		).toBe(false);
	});

	it.each([undefined, null, -1, 256, 1.5, '7'])('rejects invalid CV value %p', (cvValue) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, cvValue }
			})
		).toBe(false);
	});
});

describe('CV_NACK', () => {
	const message = {
		type: Z21ServerMessageName.CV_NACK,
		payload: {
			requestId: 'req-1',
			error: 'CV read failed'
		}
	} satisfies CvNack;

	it('accepts a valid CV nack', () => {
		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it.each([undefined, null, 42, ''])('rejects invalid request ID %p', (requestId) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, requestId }
			})
		).toBe(false);
	});

	it.each([undefined, null, 42, {}])('rejects invalid error %p', (error) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, error }
			})
		).toBe(false);
	});
});

describe('SESSION_READY', () => {
	const message = {
		type: Z21ServerMessageName.SESSION_READY,
		payload: {
			requestId: 'req-1',
			protocolVersion: PROTOCOL_VERSION
		}
	} satisfies SessionReady;

	it('accepts a valid session-ready message without server time', () => {
		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it('accepts the initial session-ready message with an empty request ID', () => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: {
					...message.payload,
					requestId: '',
					serverTime: '2026-01-01T00:00:00.000Z'
				}
			})
		).toBe(true);
	});

	it.each([undefined, null, 42])('rejects invalid request ID %p', (requestId) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, requestId }
			})
		).toBe(false);
	});

	it.each([undefined, null, 42])('rejects invalid protocol version %p', (protocolVersion) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, protocolVersion }
			})
		).toBe(false);
	});

	it.each([null, 42, {}])('rejects invalid server time %p', (serverTime) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, serverTime }
			})
		).toBe(false);
	});
});

describe('SYSTEM_STOP', () => {
	it('accepts an empty payload', () => {
		expect(
			MessageValidator.isServerToClientMessage({
				type: Z21ServerMessageName.SYSTEM_STOP,
				payload: {}
			})
		).toBe(true);
	});
});

describe('LOCO_E_STOP', () => {
	it.each([1, 1845, 9999])('accepts locomotive address %i', (addr) => {
		const message = {
			type: Z21ServerMessageName.LOCO_E_STOP,
			payload: { addr }
		} satisfies LocoEStopEvent;

		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it.each([undefined, null, 0, -1, 10000, 1.5, '1845'])('rejects invalid locomotive address %p', (addr) => {
		expect(
			MessageValidator.isServerToClientMessage({
				type: Z21ServerMessageName.LOCO_E_STOP,
				payload: { addr }
			})
		).toBe(false);
	});
});

describe('LOCO_STATE', () => {
	const message = {
		type: Z21ServerMessageName.LOCO_STATE,
		payload: {
			addr: 1845,
			speed: 63,
			dir: 'FWD',
			fns: {
				0: true,
				31: false
			},
			estop: false
		}
	} satisfies LocoState;

	it('accepts a valid locomotive state', () => {
		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it('accepts reverse direction and emergency stop', () => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: {
					...message.payload,
					speed: 0,
					dir: 'REV',
					estop: true
				}
			})
		).toBe(true);
	});

	it.each([0, 0.5, 1, 63, 126])('accepts locomotive speed %p', (speed) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, speed }
			})
		).toBe(true);
	});

	it.each([undefined, null, 0, -1, 10000, 1.5, '1845'])('rejects invalid locomotive address %p', (addr) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, addr }
			})
		).toBe(false);
	});

	it.each([undefined, null, '63', true, NaN, Infinity, -Infinity])('rejects invalid locomotive speed %p', (speed) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, speed }
			})
		).toBe(false);
	});

	it.each([undefined, null, 'LEFT', 'fwd', 1])('rejects invalid direction %p', (dir) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, dir }
			})
		).toBe(false);
	});

	it.each([undefined, null, 0, 1, 'false'])('rejects invalid emergency stop state %p', (estop) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, estop }
			})
		).toBe(false);
	});

	it('accepts an empty function map', () => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, fns: {} }
			})
		).toBe(true);
	});

	it.each([
		{ fns: undefined },
		{ fns: null },
		{ fns: [] },
		{ fns: true },
		{ fns: { '': true } },
		{ fns: { '01': true } },
		{ fns: { '-1': true } },
		{ fns: { 32: false } },
		{ fns: { '1.5': true } },
		{ fns: { '1e1': true } },
		{ fns: { F0: true } },
		{ fns: { 0: null } },
		{ fns: { 0: true, 1: 1 } },
		{ fns: { 2: 'false' } }
	])('rejects invalid function map $fns', ({ fns }) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, fns }
			})
		).toBe(false);
	});
});

describe('TURNOUT_STATE', () => {
	const message = {
		type: Z21ServerMessageName.TURNOUT_STATE,
		payload: {
			addr: 12,
			state: TurnoutState.STRAIGHT
		}
	} satisfies TurnoutStateMessage;

	it.each(Object.values(TurnoutState))('accepts turnout state %s', (state) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, state }
			})
		).toBe(true);
	});

	it.each([0, 12, 16383])('accepts turnout address %i', (addr) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, addr }
			})
		).toBe(true);
	});

	it.each([undefined, null, -1, 16384, 1.5, '12'])('rejects invalid turnout address %p', (addr) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, addr }
			})
		).toBe(false);
	});

	it.each([undefined, null, 1, 'straight', 'INVALID'])('rejects invalid turnout state %p', (state) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, state }
			})
		).toBe(false);
	});
});

describe('FEEDBACK_CHANGED', () => {
	const message = {
		type: Z21ServerMessageName.FEEDBACK_CHANGED,
		payload: {
			source: 'RBUS',
			addr: 1,
			value: 1
		}
	} satisfies FeedbackChanged;

	it.each([
		['RBUS', 0],
		['RBUS', 1],
		['CAN', 0],
		['CAN', 1],
		['LOCONET', 0],
		['LOCONET', 1]
	])('accepts feedback from %s with value %i', (source, value) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, source, value }
			})
		).toBe(true);
	});

	it.each([undefined, null, 1, 'DCC', 'can', ''])('rejects invalid feedback source %p', (source) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, source }
			})
		).toBe(false);
	});

	it.each([undefined, null, -1, 1.5, '12', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid feedback address %p', (addr) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, addr }
			})
		).toBe(false);
	});

	it.each([undefined, null, -1, 2, 0.5, true, false, '0', '1'])('rejects invalid feedback value %p', (value) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, value }
			})
		).toBe(false);
	});
});

describe('TRACK_POWER', () => {
	const message = {
		type: Z21ServerMessageName.TRACK_POWER,
		payload: {
			powerOn: true,
			emergencyStop: false,
			programmingMode: false,
			shortCircuit: false
		}
	} satisfies SystemTrackPower;

	it('accepts a valid track power message', () => {
		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it('accepts a track power message with additional source information', () => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: {
					...message.payload,
					source: 'ds.system.state'
				}
			})
		).toBe(true);
	});

	it('rejects an empty payload', () => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: {}
			})
		).toBe(false);
	});

	describe.each(['powerOn', 'emergencyStop', 'programmingMode', 'shortCircuit'] as const)('%s', (property) => {
		it.each([true, false])('accepts boolean value %p', (value) => {
			expect(
				MessageValidator.isServerToClientMessage({
					...message,
					payload: {
						...message.payload,
						[property]: value
					}
				})
			).toBe(true);
		});

		it.each([undefined, null, 0, 1, 'true', 'false'])('rejects invalid value %p', (value) => {
			expect(
				MessageValidator.isServerToClientMessage({
					...message,
					payload: {
						...message.payload,
						[property]: value
					}
				})
			).toBe(false);
		});
	});
});

describe('FIRMWARE_VERSION', () => {
	const message = {
		type: Z21ServerMessageName.FIRMWARE_VERSION,
		payload: {
			major: 1,
			minor: 25
		}
	} satisfies SystemFirmwareVersion;

	it.each([
		[0, 0],
		[1, 25],
		[99, 99],
		[100, 1],
		[999_999, 99]
	])('accepts firmware version %i.%i', (major, minor) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { major, minor }
			})
		).toBe(true);
	});

	it.each([undefined, null, -1, 1_000_000, 1.5, '1', true, NaN, Infinity])('rejects invalid major version %p', (major) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, major }
			})
		).toBe(false);
	});

	it.each([undefined, null, -1, 100, 1.5, '25', true, NaN, Infinity])('rejects invalid minor version %p', (minor) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, minor }
			})
		).toBe(false);
	});
});

describe('HARDWARE_INFO', () => {
	it.each(Object.values(HARDWARE_TYPE_BY_ID))('accepts known hardware type %s', (hardwareType) => {
		const message = {
			type: Z21ServerMessageName.HARDWARE_INFO,
			payload: { hardwareType }
		} satisfies SystemHardwareInfo;

		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it('accepts UNKNOWN as fallback hardware type', () => {
		const message = {
			type: Z21ServerMessageName.HARDWARE_INFO,
			payload: {
				hardwareType: 'UNKNOWN'
			}
		} satisfies SystemHardwareInfo;

		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it.each([undefined, null, 0x00000200, '', 'Z21_START', 'unknown', 'Z21_OTHER', true, {}])(
		'rejects invalid hardware type %p',
		(hardwareType) => {
			expect(
				MessageValidator.isServerToClientMessage({
					type: Z21ServerMessageName.HARDWARE_INFO,
					payload: { hardwareType }
				})
			).toBe(false);
		}
	);
});

describe('X_BUS_VERSION', () => {
	const message = {
		type: Z21ServerMessageName.X_BUS_VERSION,
		payload: {
			version: 'V3.6',
			cmdsId: 0x12
		}
	} satisfies SystemVersion;

	it.each(['V3.0', 'V3.6', 'V4.0', 'V8.9', 'V15.15', '3.0', 'Unknown'])('accepts X-Bus version %s', (version) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, version }
			})
		).toBe(true);
	});

	it.each([undefined, null, 3.6, true, '', 'V3', 'V3x6', 'V16.0', 'V3.16', 'V03.6', 'V3.6.1', 'UNKNOWN'])(
		'rejects invalid X-Bus version %p',
		(version) => {
			expect(
				MessageValidator.isServerToClientMessage({
					...message,
					payload: { ...message.payload, version }
				})
			).toBe(false);
		}
	);

	it.each([0, 0x12, 0x13, 0x14, 255])('accepts command station ID %i', (cmdsId) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, cmdsId }
			})
		).toBe(true);
	});

	it.each([undefined, null, -1, 256, 1.5, '18', true, NaN, Infinity])('rejects invalid command station ID %p', (cmdsId) => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: { ...message.payload, cmdsId }
			})
		).toBe(false);
	});
});

describe('Z21_CODE', () => {
	it.each([0, 1, 2, 255])('accepts Z21 code %i', (code) => {
		const message = {
			type: Z21ServerMessageName.Z21_CODE,
			payload: { code }
		} satisfies SystemCode;

		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it.each([undefined, null, -1, 256, 1.5, '1', true, NaN, Infinity])('rejects invalid Z21 code %p', (code) => {
		expect(
			MessageValidator.isServerToClientMessage({
				type: Z21ServerMessageName.Z21_CODE,
				payload: { code }
			})
		).toBe(false);
	});
});

describe('Z21_RX', () => {
	const message = {
		type: Z21ServerMessageName.Z21_RX,
		payload: {
			rawHex: '080010007b000000',
			datasets: [
				{
					kind: 'ds.serial',
					serial: 123,
					from: {
						address: '127.0.0.1',
						port: 21105
					}
				}
			],
			events: [
				{
					event: Z21EventName.SERIAL,
					payload: {
						serial: 123,
						raw: [123, 0, 0, 0]
					}
				}
			]
		}
	} satisfies Z21Rx;

	it('accepts a valid received Z21 datagram', () => {
		expect(MessageValidator.isServerToClientMessage(message)).toBe(true);
	});

	it('accepts empty dataset and event arrays', () => {
		expect(
			MessageValidator.isServerToClientMessage({
				...message,
				payload: {
					...message.payload,
					datasets: [],
					events: []
				}
			})
		).toBe(true);
	});

	it.each(['080010007b000000', '080010007B000000', 'abcdef12', 'AB'.repeat(512), 'AB'.repeat(512) + '…'])(
		'accepts valid hexadecimal data %#',
		(rawHex) => {
			expect(
				MessageValidator.isServerToClientMessage({
					...message,
					payload: { ...message.payload, rawHex }
				})
			).toBe(true);
		}
	);

	it.each([undefined, null, 42, true, '', '…', 'ABC', '01 23', '0x12', '01…02', '01...', 'GG', 'ABC…'])(
		'rejects invalid hexadecimal data %p',
		(rawHex) => {
			expect(
				MessageValidator.isServerToClientMessage({
					...message,
					payload: { ...message.payload, rawHex }
				})
			).toBe(false);
		}
	);

	describe.each(['datasets', 'events'] as const)('%s', (property) => {
		it.each([undefined, null, 1, false, '[]', {}])('rejects invalid array value %p', (value) => {
			expect(
				MessageValidator.isServerToClientMessage({
					...message,
					payload: {
						...message.payload,
						[property]: value
					}
				})
			).toBe(false);
		});
	});
});
