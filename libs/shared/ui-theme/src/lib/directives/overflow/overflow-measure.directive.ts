/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Directive, input } from '@angular/core';

import { ElementWidthObserver } from '../../utils/element-width-observer';

import type { OverflowPlacement } from './overflow.model';

/**
 * Observes the rendered width of a passive overflow measurement element.
 */
@Directive({
	selector: '[themeOverflowMeasure]',
	exportAs: 'themeOverflowMeasure',
	host: {
		class: 'fpa-overflow-measure'
	}
})
export class OverflowMeasureDirective {
	/** Current border-box width in CSS pixels. */
	public readonly width = ElementWidthObserver.observe('border-box');

	/** Placement preference or measurement role of the element. */
	public readonly overflowPlacement = input<OverflowPlacement | 'trigger'>('auto');
}
