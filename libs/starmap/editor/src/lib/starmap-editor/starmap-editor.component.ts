/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { NgClass } from '@angular/common';
import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FeatureToggleService } from '@application-platform/config';
import {
	ButtonBarComponent,
	ButtonColorDefinition,
	ButtonComponent,
	ButtonConfigModel,
	CardComponent,
	IconDefinition,
	MenuItem,
	SidebarComponent,
	ThemeModeSelectComponent
} from '@application-platform/shared/ui-theme';
import { createFileName, FILE_PERSISTENCE, Scopes } from '@application-platform/shared-ui';
import { StarMapFileService, StarMapStore } from '@application-platform/starmap-data-access';
import { Nebula, randomSpectralType, StarSystem } from '@application-platform/starmap-domain';
import { StarmapComponent } from '@application-platform/starmap-map';
import { StarMap3dComponent } from '@application-platform/starmap-renderer-3d';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';

import { i18nTextModules } from '../i18n/i18n';
import { NebulaEditorComponent } from '../nebula-editor/nebula-editor.component';
import { SystemEditorComponent } from '../system-editor/system-editor.component';

import { StarmapIconDefinition } from './starmap-icon-definition';

type EditorSelection =
	| {
			type: 'system';
			id: string;
	  }
	| {
			type: 'nebula';
			id: string;
	  };

type MapView = '2d' | '3d';

/**
 * Manages the star map editing workspace, including system and nebula selection,
 * editor state, creation actions and map-level commands.
 */
@Component({
	selector: 'starmap-editor-container',
	providers: [provideTranslocoScope(Scopes.STARMAP_EDITOR)],
	imports: [
		CardComponent,
		SystemEditorComponent,
		NebulaEditorComponent,
		StarmapComponent,
		StarMap3dComponent,
		SidebarComponent,
		ButtonBarComponent,
		ButtonComponent,
		ThemeModeSelectComponent,
		NgClass
	],
	templateUrl: './starmap-editor.component.html',
	styleUrl: './starmap-editor.component.scss'
})
export class StarmapEditorComponent {
	protected readonly selectObjectLabel = translateSignal(i18nTextModules['starmap-editor'].StarmapEditor.SelectObject);
	protected readonly fitToViewportLabel = translateSignal(i18nTextModules['starmap-editor'].StarmapEditor.FitToViewport);

	protected readonly texts = i18nTextModules['starmap-editor'];

	protected readonly store = inject(StarMapStore);
	private readonly starMapFileService = inject(StarMapFileService);
	private readonly filePersistence = inject(FILE_PERSISTENCE);
	private readonly featureToggles = inject(FeatureToggleService);

	protected readonly iconDefinition = IconDefinition;
	protected readonly ButtonColorDefinition = ButtonColorDefinition;

	protected readonly renderer3dEnabled = this.featureToggles.isEnabled('starmap.renderer3d');

	protected readonly editorSelection = signal<EditorSelection | null>(null);
	protected readonly editorOpen = signal(true);
	protected readonly mapView = signal<MapView>('2d');

	private readonly starmap = viewChild<StarmapComponent>(StarmapComponent);
	private readonly starmap3d = viewChild<StarMap3dComponent>(StarMap3dComponent);

	protected readonly menuItems = computed<MenuItem[]>(() => {
		const map = this.store.map();

		if (!map) {
			return [];
		}

		return [
			...map.systems
				.map((system) => ({
					id: `system:${system.id}`,
					label: system.name,
					icon: StarmapIconDefinition.IMPERIAL_AQUILA
				}))
				.sort((a, b) => a.label.localeCompare(b.label)),
			...map.nebulae
				.map((nebula) => ({
					id: `nebula:${nebula.id}`,
					label: nebula.name,
					icon: this.getNebulaIcon(nebula.style)
				}))
				.sort((a, b) => a.label.localeCompare(b.label))
		];
	});

	private getNebulaIcon(style: string): StarmapIconDefinition | IconDefinition {
		switch (style) {
			case 'cloud':
				return StarmapIconDefinition.CHAOS_STAR;
			case 'outline':
				return IconDefinition.LOCATION;
			case 'haze':
			default:
				return IconDefinition.FOG;
		}
	}
	protected readonly selectedSystem = computed(() => {
		const selection = this.editorSelection();

		if (selection?.type !== 'system') {
			return null;
		}

		return this.store.map()?.systems.find((system) => system.id === selection.id) ?? null;
	});

	protected readonly selectedNebula = computed(() => {
		const selection = this.editorSelection();

		if (selection?.type !== 'nebula') {
			return null;
		}

		return this.store.map()?.nebulae.find((nebula) => nebula.id === selection.id) ?? null;
	});

	protected selectMenuItem(item: MenuItem): void {
		const [type, id] = item.id.split(':', 2);

		if (!id) {
			return;
		}

		if (type === 'system') {
			this.editorSelection.set({
				type: 'system',
				id
			});

			this.store.selectSystem(id);
			return;
		}

		if (type === 'nebula') {
			this.editorSelection.set({
				type: 'nebula',
				id
			});

			this.store.selectSystem(null);
		}
	}

	protected toggleEditor(): void {
		this.editorOpen.update((open) => !open);
	}

	private readonly toolbarActions: Array<Omit<ButtonConfigModel, 'buttonText'> & { key: string }> = [
		{
			key: this.texts.StarmapEditor.NewSystem,
			color: ButtonColorDefinition.PRIMARY,
			callback: () => this.createSystem()
		},
		{
			key: this.texts.StarmapEditor.NewNebula,
			color: ButtonColorDefinition.PRIMARY,
			callback: () => this.createNebula()
		},
		{
			key: this.texts.StarmapEditor.FitToViewport,
			color: ButtonColorDefinition.PRIMARY,
			callback: () => this.fitToViewport()
		},
		{
			key: this.texts.StarmapEditor.LoadMap,
			color: ButtonColorDefinition.PRIMARY,
			callback: () => void this.loadMap()
		},
		{
			key: this.texts.StarmapEditor.SaveMap,
			color: ButtonColorDefinition.PRIMARY,
			callback: () => void this.saveMap()
		},
		{
			key: this.texts.StarmapEditor.ExportSvg,
			color: ButtonColorDefinition.PRIMARY,
			callback: () => void this.starmap()?.exportSvg()
		}
	];

	private readonly toolbarLabels = translateSignal(this.toolbarActions.map(({ key }) => key));

	protected readonly toolbarButtons = computed<ButtonConfigModel[]>(() => {
		const labels = this.toolbarLabels();
		return this.toolbarActions.map(({ color, callback }, index) => ({
			buttonText: labels.at(index) ?? '',
			color,
			callback
		}));
	});

	protected createSystem(): void {
		const map = this.store.map();

		if (!map) {
			return;
		}

		const id = this.nextSystemId(map.systems);

		const system: StarSystem = {
			id,
			name: id,
			faction: '',
			position: {
				x: 0,
				y: 0,
				z: 0
			},
			stars: [
				{
					spectralType: randomSpectralType()
				}
			],
			planets: []
		};

		this.store.addSystem(system);
		this.editorSelection.set({
			type: 'system',
			id: system.id
		});
	}

	protected createNebula(): void {
		const firstNodeId = crypto.randomUUID();
		const secondNodeId = crypto.randomUUID();

		const nebula: Nebula = {
			id: crypto.randomUUID(),
			name: 'Neuer Nebel',
			style: 'cloud',
			color: '#7a2f8f',
			opacity: 0.35,

			nodes: [
				{
					id: firstNodeId,
					position: {
						x: -1,
						y: 0,
						z: 0
					},
					radius: 2
				},
				{
					id: secondNodeId,
					position: {
						x: 1,
						y: 0,
						z: 0
					},
					radius: 2
				}
			],

			connections: [
				{
					from: firstNodeId,
					to: secondNodeId
				}
			]
		};

		this.store.addNebula(nebula);

		this.editorSelection.set({
			type: 'nebula',
			id: nebula.id
		});

		this.store.selectSystem(null);
	}

	protected deleteSystem(systemId: string): void {
		this.store.deleteSystem(systemId);
	}

	private nextSystemId(systems: StarSystem[]): string {
		const highestNumber = systems.reduce((highest, system) => {
			const match = /^S(\d+)$/.exec(system.id);

			if (!match) {
				return highest;
			}

			return Math.max(highest, Number.parseInt(match[1], 10));
		}, 0);

		return `S${String(highestNumber + 1).padStart(3, '0')}`;
	}

	protected deleteNebula(nebulaId: string): void {
		this.store.deleteNebula(nebulaId);
		this.editorSelection.set(null);
	}

	protected async loadMap(): Promise<void> {
		const content = await this.filePersistence.open({
			extensions: ['json']
		});

		if (!content) {
			return;
		}

		const map = this.starMapFileService.deserialize(content);

		this.store.setMap(map);
		this.editorSelection.set(null);
		this.store.selectSystem(null);
	}

	private async saveMap(): Promise<void> {
		const map = this.store.map();

		if (!map) {
			return;
		}

		const content = this.starMapFileService.serialize(map);

		await this.filePersistence.save(content, {
			fileName: `${createFileName(map.name)}.json`,
			extensions: ['json'],
			mimeType: 'application/json;charset=utf-8'
		});
	}

	protected show2d(): void {
		this.mapView.set('2d');
	}

	protected show3d(): void {
		if (!this.renderer3dEnabled) {
			return;
		}

		this.mapView.set('3d');
	}

	protected fitToViewport(): void {
		if (this.mapView() === '3d') {
			this.starmap3d()?.fitToViewport();
			return;
		}

		this.starmap()?.fitToViewport();
	}
}
