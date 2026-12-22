/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, input, output } from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { ButtonColorDefinition, ButtonComponent, CardComponent, IconDefinition } from '@application-platform/shared-ui-theme';
import { PLANET_TYPES, PlanetType, StarSystem } from '@application-platform/starmap-domain';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';

/**
 * Displays detail information for a selected star system.
 */
@Component({
	selector: 'starmap-system-details',
	providers: [provideTranslocoScope(Scopes.STARMAP_MAP)],
	imports: [CardComponent, ButtonComponent],
	templateUrl: './system-details.component.html',
	styleUrl: './system-details.component.scss'
})
export class SystemDetailsComponent {
	protected readonly starSystemLabel = translateSignal(i18nTextModules['starmap-map'].SystemDetails.StarSystem);
	protected readonly factionLabel = translateSignal(i18nTextModules['starmap-map'].SystemDetails.Faction);
	protected readonly starsLabel = translateSignal(i18nTextModules['starmap-map'].SystemDetails.Stars);
	protected readonly planetsLabel = translateSignal(i18nTextModules['starmap-map'].SystemDetails.Planets);
	protected readonly noPlanetsLabel = translateSignal(i18nTextModules['starmap-map'].SystemDetails.NoPlanets);

	public readonly system = input.required<StarSystem>();
	public readonly closed = output<void>();

	protected readonly ButtonColorDefinition = ButtonColorDefinition;
	protected readonly IconDefinition = IconDefinition;

	protected planetTypeLabel(type: PlanetType): string {
		return PLANET_TYPES.find((item) => item.value === type)?.label ?? type;
	}
}
