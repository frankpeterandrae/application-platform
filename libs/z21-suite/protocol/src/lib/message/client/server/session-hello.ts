/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { CommandMessage } from '../../message-types';

/**
 * Starts the client-server handshake.
 */
export type SessionHello = CommandMessage<'server', 'session.hello', { clientName?: string }>;
