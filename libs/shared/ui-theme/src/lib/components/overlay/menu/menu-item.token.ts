/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ElementRef, InjectionToken } from '@angular/core';

/** Identifies projected menu item elements. */
export const MENU_ITEM_ELEMENT = new InjectionToken<ElementRef<HTMLElement>>('MENU_ITEM_ELEMENT');
