/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { PowerPayload } from '@application-platform/z21-suite-shared';

import type { Message } from '../../message-types';

/**
 * Reports the current track power and fault state.
 */
export type SystemTrackPower = Message<'system', 'trackpower', PowerPayload>;
