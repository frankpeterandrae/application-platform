/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideHttpClient } from '@angular/common/http';
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { createTranslocoConfig, FEATURE_TOGGLES } from '@application-platform/config';
import { BrowserFilePersistenceService, FILE_PERSISTENCE, TranslocoHttpLoader } from '@application-platform/shared-ui';
import { STAR_MAP_WORKSPACE } from '@application-platform/starmap-data-access';
import { provideTransloco } from '@jsverse/transloco';
import { provideFastSVG } from '@push-based/ngx-fast-svg';
import { isTauri } from '@tauri-apps/api/core';

import { environment } from '../environments/environment';

import { appRoutes } from './app.routes';
import { BrowserStarMapWorkspaceService } from './persistence/browser-star-map-workspace.service';
import { StarMapAutosaveService } from './persistence/star-map-autosave.service';
import { TauriFilePersistenceService } from './persistence/tauri-file-persistence.service';
import { TauriStarMapWorkspaceService } from './persistence/tauri-star-map-workspace.service';

export const appConfig: ApplicationConfig = {
	providers: [
		provideTransloco({ config: createTranslocoConfig(environment.production), loader: TranslocoHttpLoader }),

		provideBrowserGlobalErrorListeners(),
		provideHttpClient(),
		provideRouter(appRoutes),

		provideFastSVG({
			url: (path: string) => {
				return path.includes('/') ? `/assets/${path}.svg` : `/assets/svg/${path}.svg`;
			}
		}),

		BrowserFilePersistenceService,
		TauriFilePersistenceService,
		BrowserStarMapWorkspaceService,
		TauriStarMapWorkspaceService,
		StarMapAutosaveService,
		{
			provide: FILE_PERSISTENCE,
			useFactory: (
				browserPersistence: BrowserFilePersistenceService,
				tauriPersistence: TauriFilePersistenceService
			): BrowserFilePersistenceService | TauriFilePersistenceService => {
				return isTauri() ? tauriPersistence : browserPersistence;
			},
			deps: [BrowserFilePersistenceService, TauriFilePersistenceService]
		},
		{
			provide: STAR_MAP_WORKSPACE,
			useFactory: (
				browserWorkspace: BrowserStarMapWorkspaceService,
				tauriWorkspace: TauriStarMapWorkspaceService
			): BrowserStarMapWorkspaceService | TauriStarMapWorkspaceService => {
				return isTauri() ? tauriWorkspace : browserWorkspace;
			},
			deps: [BrowserStarMapWorkspaceService, TauriStarMapWorkspaceService]
		},
		{
			provide: FEATURE_TOGGLES,
			useValue: environment.features
		}
	]
};
