/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, effect, inject, OnInit } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { NotificationContainerComponent } from '@application-platform/shared-ui-theme';
import { STAR_MAP_WORKSPACE, StarMapFileService, StarMapStore } from '@application-platform/starmap-data-access';
import { translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from './i18n/i18n';
import { StarMapAutosaveService } from './persistence/star-map-autosave.service';

/**
 * The root component of the application.
 */
@Component({
	imports: [RouterModule, NotificationContainerComponent],
	selector: 'starmap-root',
	templateUrl: './app.component.html',
	styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
	private readonly documentTitle = inject(Title);
	private readonly appTitle = translateSignal(i18nTextModules.starmap.App.Title);
	private readonly workspace = inject(STAR_MAP_WORKSPACE);
	private readonly starMapFileService = inject(StarMapFileService);
	private readonly store = inject(StarMapStore);
	private readonly autosaveService = inject(StarMapAutosaveService);

	constructor() {
		effect(() => {
			const title = this.appTitle();
			if (title) {
				this.documentTitle.setTitle(title);
			}
		});
	}

	ngOnInit(): void {
		void this.loadMap();
	}

	private async loadMap(): Promise<void> {
		const content = await this.workspace.load();
		const map = this.starMapFileService.deserialize(content);

		this.store.setMap(map);
		this.autosaveService.start();
	}
}
