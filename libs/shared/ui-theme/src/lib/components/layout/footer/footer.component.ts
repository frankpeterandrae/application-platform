/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component } from '@angular/core';
import { LOGGER_SOURCE } from '@application-platform/shared-ui';

/**
 * Displays the application footer.
 */
@Component({
	selector: 'theme-footer',
	templateUrl: './footer.component.html',
	host: {
		class: 'fpa-block fpa-flex-shrink-0'
	},
	providers: [{ provide: LOGGER_SOURCE, useValue: 'FooterComponent' }]
})
export class FooterComponent {
	protected readonly copyrightYear = new Date().getFullYear();
}
