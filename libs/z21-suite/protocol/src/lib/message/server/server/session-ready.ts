/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ReplyMessage } from '../../message-types';

/**
 * Confirms server readiness.
 */
export type SessionReady = ReplyMessage<
	'server',
	'session.ready',
	{
		serverTime?: string;
	}
>;
