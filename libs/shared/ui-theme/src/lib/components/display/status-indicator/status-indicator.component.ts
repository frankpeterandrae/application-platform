/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input } from '@angular/core';

import { ThemeColorDefinition } from '../../../enums';

/**
 * Displays an externally controlled LED with a visible status label.
 *
 * The label must communicate the actual status independently
 * of the LED color.
 */
@Component({
	selector: 'theme-status-indicator',
	host: {
		'[class.fpa-status-indicator-active]': 'active()',
		'[style.--fpa-status-indicator-color]': 'color()',
		'[attr.aria-label]': 'ariaLabel() || null',
		role: 'status',
		'aria-live': 'polite',
		'aria-atomic': 'true'
	},
	templateUrl: './status-indicator.component.html',
	styleUrl: './status-indicator.component.scss'
})
export class StatusIndicatorComponent {
	/** Whether the LED is illuminated. */
	public readonly active = input(false);

	/** CSS color of the illuminated LED. */
	public readonly color = input<string>(ThemeColorDefinition.SUCCESS);

	/** Visible, already translated status description. */
	public readonly label = input<string>('');

	/** Accessible status description when no visible label is provided. */
	public readonly ariaLabel = input<string>('');
}
