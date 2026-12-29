/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Signal } from '@angular/core';

import type { OverflowPlacement } from '../directives/overflow/overflow.model';

/** Describes an item in the application navigation. */
export interface MenuItem {
	id: string;
	label: string | Signal<string>;
	icon?: string;
	route?: string;
	children?: MenuItem[];
}

/** Describes a top-level navigation item with responsive placement. */
export interface TopNavbarItem extends MenuItem {
	/** Preferred placement within the navigation bar. Defaults to auto. */
	readonly placement?: OverflowPlacement;
}
