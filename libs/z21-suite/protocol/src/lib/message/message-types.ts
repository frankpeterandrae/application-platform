/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type {
	CvRead,
	CvWrite,
	LocoDrive,
	LocoEStop,
	LocoFunctionSet,
	LocoFunctionToggle,
	PomCvRead,
	PomCvWrite,
	SessionHello,
	StopAll,
	TrackPowerSet,
	TurnoutSet
} from './client';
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
	SystemStop,
	SystemTrackPower,
	SystemVersion,
	TurnoutStateMessage,
	Z21Rx
} from './server';

/**
 * Union of all messages accepted from clients.
 *
 * New client message types must also be registered in Z21CommandName.
 */
export type ClientToServer =
	| CvRead
	| CvWrite
	| LocoDrive
	| LocoEStop
	| LocoFunctionSet
	| LocoFunctionToggle
	| PomCvRead
	| PomCvWrite
	| SessionHello
	| StopAll
	| TrackPowerSet
	| TurnoutSet;

/**
 * Union of all messages sent from the server to clients.
 *
 * New server message types must also be registered in Z21ServerMessageName.
 */
export type ServerToClient =
	| CvNack
	| CvResult
	| FeedbackChanged
	| LocoEStopEvent
	| LocoState
	| SessionReady
	| SystemCode
	| SystemFirmwareVersion
	| SystemHardwareInfo
	| SystemStop
	| SystemTrackPower
	| SystemVersion
	| TurnoutStateMessage
	| Z21Rx;

/**
 * Supported roles within protocol message type strings.
 */
type RoleType = 'command' | 'replay' | 'message';

/**
 * Constructs a protocol message discriminator in the form
 * `${Domain}.${Role}.${Action}`.
 */
type MessageType<Domain extends string, Role extends RoleType, Action extends string> = `${Domain}.${Role}.${Action}`;

/**
 * Defines a client command message with a mandatory request identifier.
 */
export type CommandMessage<Domain extends string, Action extends string, TPayload = Record<string, unknown>> = {
	type: MessageType<Domain, 'command', Action>;
	payload: Payload<TPayload>;
};

/**
 * Defines a server response associated with a client request.
 */
export type ReplayMessage<Domain extends string, Action extends string, TPayload = Record<string, unknown>> = {
	type: MessageType<Domain, 'replay', Action>;
	payload: Payload<TPayload>;
};

/**
 * Defines an informational server message without an implicit request identifier.
 */
export type Message<Domain extends string, Action extends string, TPayload = Record<string, unknown>> = {
	type: MessageType<Domain, 'message', Action>;
	payload: TPayload;
};

/**
 * Ensures that request-like payloads contain a canonical request identifier.
 */
type Payload<TPayload> = Omit<TPayload, 'requestId'> & {
	requestId: string;
};
