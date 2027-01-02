/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { InjectionToken } from '@angular/core';

import type { DialogConfig } from './dialog-config.model';

/**
 * Provides the input data of the current dialog.
 */
export const DIALOG_HUB_DATA = new InjectionToken<unknown>('DialogHubData');

/**
 * Provides the configuration to the internal dialog frame.
 */
export const DIALOG_HUB_CONFIG = new InjectionToken<DialogConfig<unknown, unknown>>('DialogHubConfig');
