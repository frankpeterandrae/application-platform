/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserFilePersistenceService, BrowserFileService, FEATURE_TOGGLES, FILE_PERSISTENCE } from '@application-platform/shared-angular';
import { IconDefinition } from '@application-platform/shared-ui-theme';
import { StarMapStore } from '@application-platform/starmap-data-access';
import type { StarMap } from '@application-platform/starmap-domain';
import { WebglRendererFactory } from '@application-platform/starmap-renderer-3d';
import { TranslocoService } from '@jsverse/transloco';
import { NEVER } from 'rxjs';
import type { WebGLRenderer } from 'three';

import { setupTestingModule } from '../../test-setup';

import { StarmapEditorComponent } from './starmap-editor.component';
import { StarmapIconDefinition } from './starmap-icon-definition';

describe('StarmapEditorComponent', () => {
	let component: StarmapEditorComponent;
	let fixture: ComponentFixture<StarmapEditorComponent>;
	let store: StarMapStore;
	let filePersistence: BrowserFilePersistenceService;

	const map: StarMap = {
		id: 'map',
		name: 'Test Map',
		systems: [
			{
				id: 'S001',
				name: 'Sol',
				position: {
					x: 0,
					y: 0,
					z: 0
				},
				stars: [],
				planets: []
			},
			{
				id: 'S005',
				name: 'Alpha',
				position: {
					x: 1,
					y: 1,
					z: 0
				},
				stars: [],
				planets: []
			},
			{
				id: 'custom',
				name: 'Custom',
				position: {
					x: 2,
					y: 2,
					z: 0
				},
				stars: [],
				planets: []
			}
		],
		jumpLinks: [],
		nebulae: [
			{
				id: 'N001',
				name: 'Purple Cloud',
				style: 'cloud',
				color: '#7a2f8f',
				opacity: 0.35,
				nodes: [
					{
						id: 'node-1',
						position: {
							x: 0,
							y: 0,
							z: 0
						},
						radius: 1
					},
					{
						id: 'node-2',
						position: {
							x: 1,
							y: 0,
							z: 0
						},
						radius: 1
					}
				],
				connections: [
					{
						from: 'node-1',
						to: 'node-2'
					}
				]
			}
		]
	};

	const rendererCanvas = document.createElement('canvas');

	const webglRenderer = {
		domElement: rendererCanvas,
		setSize: vi.fn(),
		render: vi.fn(),
		dispose: vi.fn()
	} as unknown as WebGLRenderer;

	const webglRendererFactory = {
		create: vi.fn(() => webglRenderer)
	};

	beforeEach(async () => {
		globalThis.ResizeObserver = class implements ResizeObserver {
			public observe(): void {
				/* empty */
			}
			public unobserve(): void {
				/* empty */
			}
			public disconnect(): void {
				/* empty */
			}
		};

		await setupTestingModule({
			imports: [StarmapEditorComponent],
			providers: [
				BrowserFilePersistenceService,
				{
					provide: FILE_PERSISTENCE,
					useExisting: BrowserFilePersistenceService
				},
				{
					provide: FEATURE_TOGGLES,
					useValue: {
						'starmap.renderer3d': true
					}
				},
				{
					provide: WebglRendererFactory,
					useValue: webglRendererFactory
				}
			]
		});

		store = TestBed.inject(StarMapStore);

		store.setMap(structuredClone(map));
		filePersistence = TestBed.inject(BrowserFilePersistenceService);
		fixture = TestBed.createComponent(StarmapEditorComponent);

		component = fixture.componentInstance;

		fixture.detectChanges();
		await fixture.whenStable();
	});

	it('keeps toolbar labels empty while the translation catalog is loading', () => {
		const translations = vi.spyOn(TestBed.inject(TranslocoService), 'selectTranslate').mockReturnValue(NEVER);
		const pendingFixture = TestBed.createComponent(StarmapEditorComponent);

		try {
			const buttons = pendingFixture.componentInstance['toolbarButtons']();
			expect(buttons).toHaveLength(6);
			expect(buttons.map(({ buttonText }) => buttonText)).toEqual(['', '', '', '', '', '']);
		} finally {
			pendingFixture.destroy();
			translations.mockRestore();
		}
	});

	it('should build menu items from systems and nebulae', () => {
		expect((component as any).menuItems()).toEqual([
			{
				id: 'system:S005',
				label: 'Alpha',
				icon: StarmapIconDefinition.IMPERIAL_AQUILA
			},
			{
				id: 'system:custom',
				label: 'Custom',
				icon: StarmapIconDefinition.IMPERIAL_AQUILA
			},
			{
				id: 'system:S001',
				label: 'Sol',
				icon: StarmapIconDefinition.IMPERIAL_AQUILA
			},
			{
				id: 'nebula:N001',
				label: 'Purple Cloud',
				icon: StarmapIconDefinition.CHAOS_STAR
			}
		]);
	});

	it('should select a system menu item', () => {
		(component as any).selectMenuItem({
			id: 'system:S005',
			label: 'Alpha'
		});

		expect((component as any).editorSelection()).toEqual({
			type: 'system',
			id: 'S005'
		});

		expect(store.selectedSystemId()).toBe('S005');

		expect((component as any).selectedSystem()?.id).toBe('S005');

		expect((component as any).selectedNebula()).toBeNull();
	});

	it('should select a nebula menu item and clear the selected system', () => {
		store.selectSystem('S001');

		(component as any).selectMenuItem({
			id: 'nebula:N001',
			label: 'Purple Cloud'
		});

		expect((component as any).editorSelection()).toEqual({
			type: 'nebula',
			id: 'N001'
		});

		expect(store.selectedSystemId()).toBeNull();

		expect((component as any).selectedNebula()?.id).toBe('N001');

		expect((component as any).selectedSystem()).toBeNull();
	});

	it('should ignore a malformed menu item', () => {
		(component as any).selectMenuItem({
			id: 'invalid',
			label: 'Invalid'
		});

		expect((component as any).editorSelection()).toBeNull();
	});

	it('should toggle the editor', () => {
		expect((component as any).editorOpen()).toBe(true);

		(component as any).toggleEditor();

		expect((component as any).editorOpen()).toBe(false);

		(component as any).toggleEditor();

		expect((component as any).editorOpen()).toBe(true);
	});

	it('should create the next sequential system id', () => {
		(component as any).createSystem();

		const currentMap = store.map();

		expect(currentMap?.systems.some((system) => system.id === 'S006')).toBe(true);

		expect((component as any).editorSelection()).toEqual({
			type: 'system',
			id: 'S006'
		});
	});

	it('should ignore non-standard system ids when calculating the next id', () => {
		(component as any).createSystem();

		expect(store.map()?.systems.some((system) => system.id === 'S006')).toBe(true);
	});

	it('should not create a system when no map exists', () => {
		store.clear();

		(component as any).createSystem();

		expect(store.map()).toBeNull();
	});

	it('should create a nebula and select it', () => {
		const before = store.map()!.nebulae.length;

		(component as any).createNebula();

		const currentMap = store.map()!;

		expect(currentMap.nebulae).toHaveLength(before + 1);

		const created = currentMap.nebulae.at(-1)!;

		expect(created).toMatchObject({
			name: 'Neuer Nebel',
			style: 'cloud',
			color: '#7a2f8f',
			opacity: 0.35
		});

		expect(created.nodes).toHaveLength(2);
		expect(created.connections).toHaveLength(1);

		expect((component as any).editorSelection()).toEqual({
			type: 'nebula',
			id: created.id
		});

		expect(store.selectedSystemId()).toBeNull();
	});

	it('should delete a system', () => {
		(component as any).deleteSystem('S001');

		expect(store.map()?.systems.some((system) => system.id === 'S001')).toBe(false);
	});

	it('should delete a nebula and clear the editor selection', () => {
		(component as any).selectMenuItem({
			id: 'nebula:N001',
			label: 'Purple Cloud'
		});

		(component as any).deleteNebula('N001');

		expect(store.map()?.nebulae).toHaveLength(0);

		expect((component as any).editorSelection()).toBeNull();
	});

	it('should return no menu items when no map exists', () => {
		store.clear();

		expect((component as any).menuItems()).toEqual([]);
	});

	it('should load a map from a file', async () => {
		const loadedMap: StarMap = {
			id: 'loaded-map',
			name: 'Loaded Map',
			systems: [],
			jumpLinks: [],
			nebulae: []
		};

		const content = JSON.stringify({
			version: 1,
			map: loadedMap
		});

		vi.spyOn(filePersistence, 'open').mockResolvedValue(content);

		await (component as any).loadMap();

		expect(filePersistence.open).toHaveBeenCalledWith({
			extensions: ['json']
		});

		expect(store.map()).toEqual(loadedMap);
		expect((component as any).editorSelection()).toBeNull();
		expect(store.selectedSystemId()).toBeNull();
	});

	it('should not load a map when no file is selected', async () => {
		const originalMap = store.map();

		vi.spyOn(filePersistence, 'open').mockResolvedValue(null);

		await (component as any).loadMap();

		expect(filePersistence.open).toHaveBeenCalledWith({
			extensions: ['json']
		});

		expect(store.map()).toEqual(originalMap);
	});

	it('should save the current map as json', () => {
		const browserFileService = TestBed.inject(BrowserFileService);

		const saveSpy = vi.spyOn(browserFileService, 'save').mockImplementation(() => undefined);

		(component as any).saveMap();

		expect(saveSpy).toHaveBeenCalledWith(expect.any(String), 'test-map.json', 'application/json;charset=utf-8');

		const content = saveSpy.mock.calls[0][0];

		expect(JSON.parse(content)).toEqual({
			version: 1,
			map
		});
	});

	it('should not save when no map exists', () => {
		const browserFileService = TestBed.inject(BrowserFileService);

		const saveSpy = vi.spyOn(browserFileService, 'save').mockImplementation(() => undefined);

		store.clear();

		(component as any).saveMap();

		expect(saveSpy).not.toHaveBeenCalled();
	});

	it('should execute the create system toolbar action', () => {
		const button = (component as any).toolbarButtons().find((button: any) => button.buttonText === 'New system');

		button.callback();

		expect(store.map()?.systems).toHaveLength(4);
	});

	it('should execute the create nebula toolbar action', () => {
		const button = (component as any).toolbarButtons().find((button: any) => button.buttonText === 'New nebula');

		button.callback();

		expect(store.map()?.nebulae).toHaveLength(2);
	});

	it('should execute the save map toolbar action', () => {
		const browserFileService = TestBed.inject(BrowserFileService);

		const saveSpy = vi.spyOn(browserFileService, 'save').mockImplementation(() => undefined);

		const button = (component as any).toolbarButtons().find((button: any) => button.buttonText === 'Save map');

		button.callback();

		expect(saveSpy).toHaveBeenCalled();
	});

	it('should use the correct nebula icons', () => {
		const getNebulaIcon = (component as any).getNebulaIcon.bind(component);

		expect(getNebulaIcon('cloud')).toBe(StarmapIconDefinition.CHAOS_STAR);
		expect(getNebulaIcon('outline')).toBe(IconDefinition.LOCATION);
		expect(getNebulaIcon('haze')).toBe(IconDefinition.FOG);
		expect(getNebulaIcon('unknown')).toBe(IconDefinition.FOG);
	});

	it('should execute the fit to viewport toolbar action', () => {
		const starmap = (component as any).starmap();

		const spy = vi.spyOn(starmap, 'fitToViewport');

		const button = (component as any).toolbarButtons().find((button: any) => button.buttonText === 'Fit map to view');

		button.callback();

		expect(spy).toHaveBeenCalled();
	});

	it('should execute the load map toolbar action', async () => {
		const openSpy = vi.spyOn(filePersistence, 'open').mockResolvedValue(null);

		const button = (component as any).toolbarButtons().find((button: any) => button.buttonText === 'Load map');

		button.callback();

		await vi.waitFor(() => {
			expect(openSpy).toHaveBeenCalledWith({
				extensions: ['json']
			});
		});
	});

	it('should execute the svg export toolbar action', () => {
		const starmap = (component as any).starmap();

		const spy = vi.spyOn(starmap, 'exportSvg');

		const button = (component as any).toolbarButtons().find((button: any) => button.buttonText === 'Export SVG');

		button.callback();

		expect(spy).toHaveBeenCalled();
	});

	it('should start in 2d view', () => {
		expect((component as any).mapView()).toBe('2d');

		expect(fixture.nativeElement.querySelector('starmap-container')).toBeTruthy();
		expect(fixture.nativeElement.querySelector('starmap-3d-container')).toBeNull();
	});

	it('should switch to 3d view', () => {
		(component as any).show3d();

		fixture.detectChanges();

		expect((component as any).mapView()).toBe('3d');

		expect(fixture.nativeElement.querySelector('starmap-container')).toBeNull();
		expect(fixture.nativeElement.querySelector('starmap-3d-container')).toBeTruthy();
	});

	it('should switch back to 2d view', () => {
		(component as any).show3d();
		fixture.detectChanges();

		(component as any).show2d();
		fixture.detectChanges();

		expect((component as any).mapView()).toBe('2d');

		expect(fixture.nativeElement.querySelector('starmap-container')).toBeTruthy();
		expect(fixture.nativeElement.querySelector('starmap-3d-container')).toBeNull();
	});

	it('should keep 3d disabled when the feature toggle is off', async () => {
		TestBed.resetTestingModule();

		await setupTestingModule({
			imports: [StarmapEditorComponent],
			providers: [
				BrowserFilePersistenceService,
				{
					provide: FILE_PERSISTENCE,
					useExisting: BrowserFilePersistenceService
				},
				{
					provide: FEATURE_TOGGLES,
					useValue: {
						'starmap.renderer3d': false
					}
				}
			]
		});

		const disabledStore = TestBed.inject(StarMapStore);
		disabledStore.setMap(structuredClone(map));

		const disabledFixture = TestBed.createComponent(StarmapEditorComponent);
		const disabledComponent = disabledFixture.componentInstance;

		disabledFixture.detectChanges();
		await disabledFixture.whenStable();

		(disabledComponent as any).show3d();
		disabledFixture.detectChanges();

		expect((disabledComponent as any).renderer3dEnabled).toBe(false);
		expect((disabledComponent as any).mapView()).toBe('2d');

		expect(disabledFixture.nativeElement.querySelector('starmap-3d-container')).toBeNull();

		disabledFixture.destroy();
	});

	it('should expose map actions as an accessible toolbar in 2D mode', () => {
		const host: HTMLElement = fixture.nativeElement;
		const toolbar = host.querySelector('theme-button-bar [role="toolbar"]');

		expect(toolbar).not.toBeNull();
		expect(toolbar?.getAttribute('aria-label')).toBe('Map tools');
		expect(toolbar?.querySelectorAll('button')).toHaveLength(6);
		expect(toolbar?.querySelectorAll('button[tabindex="0"]')).toHaveLength(1);
	});
});
