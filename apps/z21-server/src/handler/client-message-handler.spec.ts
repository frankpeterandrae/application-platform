/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { LocoManager } from '@application-platform/domain';
import { PROTOCOL_VERSION, Z21CommandName, Z21ServerMessageName, type PomCvRead, type PomCvWrite } from '@application-platform/protocol';
import { DeepMock, type DeepMocked } from '@application-platform/shared-node-test';
import { LocoFunctionSwitchType, type Z21CommandService } from '@application-platform/z21';
import { TurnoutState } from '@application-platform/z21-shared';
import { afterEach, beforeEach, describe, expect, it, vi, type MockedFunction } from 'vitest';
import type { WebSocket as WsWebSocket } from 'ws';

import type { CvProgrammingService } from '../services/cv-programming-service';

import { ClientMessageHandler, type BroadcastFn, type ReplyFn } from './client-message-handler';

describe('ClientMessageHandler', () => {
	let handler: ClientMessageHandler;
	let locoManager: DeepMocked<LocoManager>;
	let z21Service: DeepMocked<Z21CommandService>;
	let cvProgrammingService: DeepMocked<CvProgrammingService>;
	let broadcast: MockedFunction<BroadcastFn>;
	let reply: MockedFunction<ReplyFn>;

	const ws = DeepMock<WsWebSocket>();

	beforeEach(() => {
		locoManager = DeepMock<LocoManager>();
		z21Service = DeepMock<Z21CommandService>();
		cvProgrammingService = DeepMock<CvProgrammingService>();

		broadcast = vi.fn();
		reply = vi.fn();

		locoManager.setSpeed.mockReturnValue({
			speed: 0,
			dir: 'FWD',
			fns: {},
			estop: false
		});

		handler = new ClientMessageHandler(locoManager, z21Service, cvProgrammingService, reply, broadcast);
	});

	it('ignores session hello messages', async () => {
		await handler.handle(
			{
				type: Z21CommandName.SESSION_HELLO,
				payload: {
					requestId: 'session-1',
					protocolVersion: PROTOCOL_VERSION
				}
			},
			ws
		);

		expect(broadcast).not.toHaveBeenCalled();
		expect(reply).not.toHaveBeenCalled();
	});

	it('sets track power and broadcasts the requested state', async () => {
		await handler.handle(
			{
				type: Z21CommandName.TRACK_POWER_SET,
				payload: {
					requestId: 'power-1',
					powerOn: true
				}
			},
			ws
		);

		expect(z21Service.sendTrackPower).toHaveBeenCalledWith(true);

		expect(broadcast).toHaveBeenCalledWith({
			type: Z21ServerMessageName.TRACK_POWER,
			payload: {
				powerOn: true,
				shortCircuit: false,
				emergencyStop: false,
				programmingMode: false
			}
		});
	});

	describe('locomotive drive', () => {
		beforeEach(() => {
			vi.useFakeTimers();
		});

		afterEach(() => {
			vi.clearAllTimers();
			vi.useRealTimers();
		});

		it('updates local state immediately and sends the drive command after the throttle interval', async () => {
			locoManager.setSpeed.mockReturnValue({
				speed: 0.5,
				dir: 'REV',
				fns: { 0: true },
				estop: false
			});

			await handler.handle(
				{
					type: Z21CommandName.LOCO_DRIVE,
					payload: {
						requestId: 'drive-1',
						addr: 5,
						speedStep: 63,
						dir: 'REV'
					}
				},
				ws
			);

			expect(locoManager.setSpeed).toHaveBeenCalledWith(5, 0.5, 'REV');
			expect(z21Service.setLocoDrive).not.toHaveBeenCalled();

			expect(broadcast).toHaveBeenCalledWith({
				type: Z21ServerMessageName.LOCO_STATE,
				payload: {
					addr: 5,
					speed: 0.5,
					dir: 'REV',
					fns: { 0: true },
					estop: false
				}
			});

			vi.advanceTimersByTime(50);

			expect(z21Service.setLocoDrive).toHaveBeenCalledExactlyOnceWith(5, 63, 'REV');
		});

		it('sends only the most recent pending drive command for one locomotive', async () => {
			await handler.handle(
				{
					type: Z21CommandName.LOCO_DRIVE,
					payload: {
						requestId: 'drive-1',
						addr: 5,
						speedStep: 25,
						dir: 'FWD'
					}
				},
				ws
			);

			await handler.handle(
				{
					type: Z21CommandName.LOCO_DRIVE,
					payload: {
						requestId: 'drive-2',
						addr: 5,
						speedStep: 100,
						dir: 'REV'
					}
				},
				ws
			);

			vi.advanceTimersByTime(50);

			expect(z21Service.setLocoDrive).toHaveBeenCalledExactlyOnceWith(5, 100, 'REV');
		});

		it('cancels a pending drive when emergency stop is requested', async () => {
			await handler.handle(
				{
					type: Z21CommandName.LOCO_DRIVE,
					payload: {
						requestId: 'drive-1',
						addr: 5,
						speedStep: 100,
						dir: 'FWD'
					}
				},
				ws
			);

			await handler.handle(
				{
					type: Z21CommandName.LOCO_E_STOP,
					payload: {
						requestId: 'estop-1',
						addr: 5
					}
				},
				ws
			);

			vi.advanceTimersByTime(50);

			expect(z21Service.setLocoDrive).not.toHaveBeenCalled();
			expect(z21Service.setLocoEStop).toHaveBeenCalledExactlyOnceWith(5);
			expect(z21Service.getLocoInfo).toHaveBeenCalledExactlyOnceWith(5);
		});
	});

	it.each([
		[true, LocoFunctionSwitchType.ON],
		[false, LocoFunctionSwitchType.OFF]
	] as const)('sets a locomotive function and broadcasts the resulting state', async (on, expectedSwitchType) => {
		locoManager.setFunction.mockReturnValue({
			speed: 0.3,
			dir: 'FWD',
			fns: { 2: on },
			estop: false
		});

		await handler.handle(
			{
				type: Z21CommandName.LOCO_FUNCTION_SET,
				payload: {
					requestId: 'function-1',
					addr: 7,
					fn: 2,
					on
				}
			},
			ws
		);

		expect(locoManager.setFunction).toHaveBeenCalledWith(7, 2, on);

		expect(z21Service.setLocoFunction).toHaveBeenCalledWith(7, 2, expectedSwitchType);

		expect(broadcast).toHaveBeenCalledWith({
			type: Z21ServerMessageName.LOCO_STATE,
			payload: {
				addr: 7,
				speed: 0.3,
				dir: 'FWD',
				fns: { 2: on },
				estop: false
			}
		});
	});

	it('toggles a locomotive function based on the current state', async () => {
		locoManager.getState.mockReturnValue({
			speed: 0,
			dir: 'FWD',
			fns: {
				3: true
			},
			estop: false
		});

		locoManager.setFunction.mockReturnValue({
			speed: 0,
			dir: 'FWD',
			fns: {
				3: false
			},
			estop: false
		});

		await handler.handle(
			{
				type: Z21CommandName.LOCO_FUNCTION_TOGGLE,
				payload: {
					requestId: 'toggle-1',
					addr: 9,
					fn: 3
				}
			},
			ws
		);

		expect(locoManager.setFunction).toHaveBeenCalledWith(9, 3, false);

		expect(z21Service.setLocoFunction).toHaveBeenCalledWith(9, 3, LocoFunctionSwitchType.TOGGLE);
	});

	it.each([
		[TurnoutState.STRAIGHT, 0],
		[TurnoutState.DIVERGING, 1]
	] as const)('sets turnout state using the corresponding port', async (state, expectedPort) => {
		await handler.handle(
			{
				type: Z21CommandName.TURNOUT_SET,
				payload: {
					requestId: 'turnout-1',
					addr: 42,
					state,
					pulseMs: 250
				}
			},
			ws
		);

		expect(z21Service.setTurnout).toHaveBeenCalledWith(42, expectedPort, {
			queue: true,
			pulseMs: 250
		});

		expect(z21Service.getTurnoutInfo).toHaveBeenCalledWith(42);
	});

	it('uses the default turnout pulse duration', async () => {
		await handler.handle(
			{
				type: Z21CommandName.TURNOUT_SET,
				payload: {
					requestId: 'turnout-1',
					addr: 42,
					state: TurnoutState.STRAIGHT
				}
			},
			ws
		);

		expect(z21Service.setTurnout).toHaveBeenCalledWith(42, 0, {
			queue: true,
			pulseMs: 100
		});
	});

	it('sends the global stop command', async () => {
		await handler.handle(
			{
				type: Z21CommandName.LOCO_STOP_ALL,
				payload: {
					requestId: 'stop-1'
				}
			},
			ws
		);

		expect(z21Service.setStop).toHaveBeenCalledOnce();
	});

	describe('CV programming', () => {
		it('replies with the CV result after a successful read', async () => {
			cvProgrammingService.readCv.mockResolvedValue({
				cvAddress: 29,
				cvValue: 42
			});

			await handler.handle(
				{
					type: Z21CommandName.CV_READ,
					payload: {
						requestId: 'read-1',
						cvAddress: 29
					}
				},
				ws
			);

			expect(cvProgrammingService.readCv).toHaveBeenCalledWith(29);

			expect(reply).toHaveBeenCalledWith(ws, {
				type: Z21ServerMessageName.CV_RESULT,
				payload: {
					requestId: 'read-1',
					cvAddress: 29,
					cvValue: 42
				}
			});
		});

		it('replies with a nack when reading a CV fails', async () => {
			cvProgrammingService.readCv.mockRejectedValue(new Error('read failed'));

			await handler.handle(
				{
					type: Z21CommandName.CV_READ,
					payload: {
						requestId: 'read-1',
						cvAddress: 29
					}
				},
				ws
			);

			expect(reply).toHaveBeenCalledWith(ws, {
				type: Z21ServerMessageName.CV_NACK,
				payload: {
					requestId: 'read-1',
					error: 'read failed'
				}
			});
		});

		it('replies with the written value after a successful write', async () => {
			cvProgrammingService.writeCv.mockResolvedValue(undefined);

			await handler.handle(
				{
					type: Z21CommandName.CV_WRITE,
					payload: {
						requestId: 'write-1',
						cvAddress: 8,
						cvValue: 7
					}
				},
				ws
			);

			expect(cvProgrammingService.writeCv).toHaveBeenCalledWith(8, 7);

			expect(reply).toHaveBeenCalledWith(ws, {
				type: Z21ServerMessageName.CV_RESULT,
				payload: {
					requestId: 'write-1',
					cvAddress: 8,
					cvValue: 7
				}
			});
		});

		it('replies with a nack when writing a CV fails', async () => {
			cvProgrammingService.writeCv.mockRejectedValue('write failed');

			await handler.handle(
				{
					type: Z21CommandName.CV_WRITE,
					payload: {
						requestId: 'write-1',
						cvAddress: 8,
						cvValue: 7
					}
				},
				ws
			);

			expect(reply).toHaveBeenCalledWith(ws, {
				type: Z21ServerMessageName.CV_NACK,
				payload: {
					requestId: 'write-1',
					error: 'write failed'
				}
			});
		});
	});

	it.each([
		{
			type: Z21CommandName.POM_CV_READ,
			payload: {
				requestId: 'pom-read-1',
				address: 1845,
				cvAddress: 29
			}
		},
		{
			type: Z21CommandName.POM_CV_WRITE,
			payload: {
				requestId: 'pom-write-1',
				address: 1845,
				cvAddress: 29,
				cvValue: 42
			}
		}
	] satisfies (PomCvRead | PomCvWrite)[])('ignores unsupported command $type', async (message) => {
		await handler.handle(message, ws);

		expect(cvProgrammingService.readCv).not.toHaveBeenCalled();
		expect(cvProgrammingService.writeCv).not.toHaveBeenCalled();
		expect(reply).not.toHaveBeenCalled();
	});
});
