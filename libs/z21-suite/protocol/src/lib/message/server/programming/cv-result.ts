/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ReplyMessage } from '../../message-types';

export type CvResult = ReplyMessage<
	'programming',
	'cv.result',
	{
		cvAddress: number;
		cvValue: number;
	}
>;
