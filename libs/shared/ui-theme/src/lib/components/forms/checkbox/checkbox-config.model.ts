/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

/**
 * Configuration for an individual checkbox within a checkbox group.
 */
export interface CheckboxConfig {
	label: string;
	id?: string;
	value: string;
	disabled?: boolean;
	checked?: boolean;
}
