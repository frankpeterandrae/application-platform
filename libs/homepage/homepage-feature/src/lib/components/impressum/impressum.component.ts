/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { IconDefinition } from '@application-platform/shared/ui-theme';
import { Scopes } from '@application-platform/shared-ui';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';
import { catchError, map, of } from 'rxjs';

import { i18nTextModules } from '../../i18n/i18n';

import { IMPRESSUM_CONFIG_URL, ImpressumConfigValidator } from './impressum-config';

const labels = i18nTextModules['homepage-feature'].ImpressumComponent.lbl;

/** Displays the legal notice supplied by the host. */
@Component({
	selector: 'homepage-feature-impressum',
	imports: [FastSvgComponent],
	providers: [provideTranslocoScope(Scopes.HOMEPAGE_FEATURE)],
	templateUrl: './impressum.component.html',
	styleUrl: './impressum.component.scss'
})
export class ImpressumComponent {
	protected readonly icons = IconDefinition;
	protected readonly title = translateSignal(labels.Title);
	protected readonly loadingLabel = translateSignal(labels.Loading);
	protected readonly loadErrorLabel = translateSignal(labels.LoadError);
	protected readonly providerLabel = translateSignal(labels.Provider);
	protected readonly contactLabel = translateSignal(labels.Contact);
	protected readonly emailLabel = translateSignal(labels.Email);
	protected readonly additionalInformationLabel = translateSignal(labels.AdditionalInformation);

	protected readonly config = toSignal(
		inject(HttpClient)
			.get<unknown>(IMPRESSUM_CONFIG_URL)
			.pipe(
				map((value) => (ImpressumConfigValidator.isValid(value) ? value : null)),
				catchError(() => of(null))
			),
		{ initialValue: undefined }
	);
}
