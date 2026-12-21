/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ReplyMessage } from '../../message-types';

export type CvNack = ReplyMessage<
	'programming',
	'cv.nack',
	{
		error: string;
	}
>;
