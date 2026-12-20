/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Message } from '../../message-types';

/**
 * Sources that can emit feedback events.
 * 'RBUS', 'CAN', and 'LOCONET' correspond to supported bus types.
 */
export const FeedbackSource = {
	RBUS: 'RBUS',
	CAN: 'CAN',
	LOCONET: 'LOCONET'
} as const;

export type FeedbackSource = (typeof FeedbackSource)[keyof typeof FeedbackSource];

/**
 * Reports a feedback sensor change from a given source.
 */
export type FeedbackChanged = Message<
	'feedback',
	'changed',
	{
		source: FeedbackSource;
		addr: number;
		value: 0 | 1;
	}
>;
