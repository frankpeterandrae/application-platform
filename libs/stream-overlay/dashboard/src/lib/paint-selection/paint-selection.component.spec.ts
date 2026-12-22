/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { Scopes } from '@application-platform/shared-angular';
import { type Paint, type PaintBrandDefinition, type PaintId } from '@application-platform/shared-paint';
import { NotificationService } from '@application-platform/shared-ui-theme';
import { NfcTagService, PaintService } from '@application-platform/stream-overlay-data-access';
import { PaintApiService } from '@application-platform/stream-overlay-paint-api';
import { of, Subject, throwError } from 'rxjs';
import { assert, vi } from 'vitest';

import { setupTestingModule } from '../../test-setup';
import { i18nTextModules } from '../i18n/i18n';

import { PaintSelectionComponent } from './paint-selection.component';

describe('PaintSelectionComponent', () => {
	const brands: PaintBrandDefinition[] = [
		{
			id: 'citadel',
			label: 'Citadel'
		}
	];

	const paints: Paint[] = [
		{
			id: 'citadel:B',
			brand: 'citadel',
			sku: 'B',
			name: 'Paint B',
			mainColor: '#222222',
			colorGroups: ['blue']
		},
		{
			id: 'citadel:A',
			brand: 'citadel',
			sku: 'A',
			name: 'Paint A',
			mainColor: '#111111',
			colorGroups: ['red']
		}
	];

	const paintApiService = {
		getBrands: vi.fn(),
		getPaints: vi.fn(),
		getRecentPaints: vi.fn()
	};

	const paintService = {
		paintChanged$: new Subject<Paint | undefined>(),
		selectPaint: vi.fn()
	};

	const router = {
		navigate: vi.fn()
	};

	const notificationService = {
		error: vi.fn()
	};

	const assignedPaintIds = signal<ReadonlySet<PaintId>>(new Set<PaintId>());

	const nfcAvailable = signal(true);

	const nfcTagService = {
		hasTags: (paintId: PaintId): boolean | undefined => (nfcAvailable() ? assignedPaintIds().has(paintId) : undefined)
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		paintApiService.getBrands.mockReturnValue(of(brands));

		paintApiService.getPaints.mockReturnValue(of(paints));

		paintApiService.getRecentPaints.mockReturnValue(of([]));
		assignedPaintIds.set(new Set<PaintId>());
		nfcAvailable.set(true);

		await setupTestingModule({
			imports: [PaintSelectionComponent],
			providers: [
				{
					provide: PaintApiService,
					useValue: paintApiService
				},
				{
					provide: PaintService,
					useValue: paintService
				},
				{
					provide: Router,
					useValue: router
				},
				{
					provide: ActivatedRoute,
					useValue: {}
				},
				{
					provide: NotificationService,
					useValue: notificationService
				},
				{
					provide: NfcTagService,
					useValue: nfcTagService
				}
			]
		});
	});

	it('should load brands, paints and recent paints on creation', () => {
		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		expect(paintApiService.getBrands).toHaveBeenCalledTimes(1);

		expect(paintApiService.getPaints).toHaveBeenCalledTimes(1);

		expect(paintApiService.getRecentPaints).toHaveBeenCalledTimes(1);
	});

	it('should sort paints by sku before creating selector slots', () => {
		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		const component = fixture.componentInstance as any;

		component.press(8); // Citadel
		component.press(0); // Rot

		expect(component.slots()[0].button).toMatchObject({
			type: 'paint',
			label: 'Paint A'
		});
	});

	it('should ignore press when selector is not initialized', () => {
		paintApiService.getBrands.mockReturnValue(of());

		const fixture = TestBed.createComponent(PaintSelectionComponent);

		const component = fixture.componentInstance as any;

		expect(() => component.press(0)).not.toThrow();

		expect(paintService.selectPaint).not.toHaveBeenCalled();
	});

	it('should select paint and update recent paints', () => {
		paintApiService.getRecentPaints.mockReturnValue(of(['citadel:B']));

		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		const component = fixture.componentInstance as any;

		component.press(8); // Citadel
		component.press(0); // Rot
		component.press(0); // Paint A

		expect(paintService.selectPaint).toHaveBeenCalledWith(paints[1]);
		expect(component.slots()[0].button.label).toBe('Paint B');
		paintApiService.getRecentPaints.mockReturnValue(of(['citadel:A', 'citadel:B']));
		paintService.paintChanged$.next(paints[1]);

		expect(component.slots()[0].button).toMatchObject({
			type: 'paint',
			label: 'Paint A'
		});

		expect(component.slots()[1].button).toMatchObject({
			type: 'paint',
			label: 'Paint B'
		});
	});

	it('should move an already recent paint to the front without duplicating it', () => {
		paintApiService.getRecentPaints.mockReturnValue(of(['citadel:A', 'citadel:B']));

		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		const component = fixture.componentInstance as any;

		component.press(8);
		component.press(1); // blau
		component.press(0); // Paint B
		paintApiService.getRecentPaints.mockReturnValue(of(['citadel:B', 'citadel:A']));
		paintService.paintChanged$.next(paints[0]);

		const recentIds = component
			.slots()
			.slice(0, 8)
			.filter((slot: any) => slot.button.type === 'paint')
			.map((slot: any) => slot.button.paint.id);

		expect(recentIds).toEqual(['citadel:B', 'citadel:A']);
	});

	it('refreshes after an external selection and ignores stale responses', () => {
		const fixture = TestBed.createComponent(PaintSelectionComponent);
		const stale = new Subject<PaintId[]>();
		paintApiService.getRecentPaints.mockReturnValueOnce(stale).mockReturnValueOnce(of([paints[1].id, paints[0].id]));
		paintService.paintChanged$.next(paints[0]);
		paintService.paintChanged$.next(paints[1]);
		stale.next([paints[0].id]);
		const slots = fixture.componentInstance['slots']();
		expect(slots[0].button).toMatchObject({ label: 'Paint A' });
		expect(slots[1].button).toMatchObject({ label: 'Paint B' });
		expect(paintService.selectPaint).not.toHaveBeenCalled();
		expect(paintApiService.getPaints).toHaveBeenCalledOnce();
		fixture.destroy();
		paintService.paintChanged$.next(undefined);
		expect(paintApiService.getRecentPaints).toHaveBeenCalledTimes(3);
	});

	it('should navigate to dashboard on home action', () => {
		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		const component = fixture.componentInstance as any;

		component.press(24);

		expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
	});

	it('should keep only the eight most recent paints', () => {
		const recentPaints = Array.from({ length: 9 }, (_, index): Paint => ({
			id: `citadel:${index}`,
			brand: 'citadel',
			sku: `${index}`,
			name: `Paint ${index}`,
			mainColor: '#000000',
			colorGroups: ['red']
		}));

		paintApiService.getPaints.mockReturnValue(of(recentPaints));

		paintApiService.getRecentPaints.mockReturnValue(of(recentPaints.slice(0, 8).map((paint) => paint.id)));

		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		const component = fixture.componentInstance as any;

		component.press(8); // Citadel
		component.press(0); // Rot
		component.press(8); // Paint 8
		paintApiService.getRecentPaints.mockReturnValue(of([recentPaints[8].id, ...recentPaints.slice(0, 7).map((p) => p.id)]));
		paintService.paintChanged$.next(recentPaints[8]);

		const recentIds = component
			.slots()
			.slice(0, 8)
			.filter((slot: any) => slot.button.type === 'paint')
			.map((slot: any) => slot.button.paint.id);

		expect(recentIds).toHaveLength(8);
		expect(recentIds[0]).toBe('citadel:8');
	});

	it.each(['getBrands', 'getPaints', 'getRecentPaints'] as const)('should notify when %s fails', (method) => {
		paintApiService[method].mockReturnValueOnce(throwError(() => new Error('Request failed')));

		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
			key: i18nTextModules['stream-overlay-dashboard'].PaintSelection.msg.LoadFailed,
			scope: Scopes.STREAM_DASHBOARD
		});

		expect(fixture.componentInstance['slots']()).toHaveLength(0);
		expect(paintService.selectPaint).not.toHaveBeenCalled();
	});

	it('should not show an error notification when loading succeeds', () => {
		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		expect(fixture.componentInstance['slots']().length).toBeGreaterThan(0);

		expect(notificationService.error).not.toHaveBeenCalled();
	});

	it('should unsubscribe from pending requests when destroyed', () => {
		const response = new Subject<Paint[]>();

		paintApiService.getPaints.mockReturnValueOnce(response);

		const fixture = TestBed.createComponent(PaintSelectionComponent);

		fixture.detectChanges();

		expect(response.observed).toBe(true);

		fixture.destroy();

		expect(response.observed).toBe(false);

		response.error(new Error('Request failed'));

		expect(notificationService.error).not.toHaveBeenCalled();
	});

	describe('NFC indicators', () => {
		let fixture: ComponentFixture<PaintSelectionComponent>;
		let element: HTMLElement;

		const nfcIndicatorSelector = '[title="NFC-Tag zugeordnet"]';

		beforeEach(() => {
			paintApiService.getRecentPaints.mockReturnValue(of(['citadel:A', 'citadel:B']));

			assignedPaintIds.set(new Set<PaintId>(['citadel:A']));

			fixture = TestBed.createComponent(PaintSelectionComponent);

			element = fixture.nativeElement as HTMLElement;

			fixture.detectChanges();
		});

		function getPaintButton(name: string): HTMLButtonElement {
			const button = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find((item) =>
				item.textContent?.includes(name)
			);

			assert(button);

			return button;
		}

		it('should display an NFC indicator for a paint with an assigned tag', () => {
			const button = getPaintButton('Paint A');

			expect(button.querySelector(nfcIndicatorSelector)).not.toBeNull();
		});

		it('should not display an NFC indicator for a paint without an assigned tag', () => {
			const button = getPaintButton('Paint B');

			expect(button.querySelector(nfcIndicatorSelector)).toBeNull();
		});

		it('should display an NFC indicator when a tag is assigned', () => {
			assignedPaintIds.set(new Set<PaintId>(['citadel:A', 'citadel:B']));

			fixture.detectChanges();

			expect(getPaintButton('Paint B').querySelector(nfcIndicatorSelector)).not.toBeNull();
		});

		it('should remove the NFC indicator when the association is deleted', () => {
			assignedPaintIds.set(new Set<PaintId>());

			fixture.detectChanges();

			expect(element.querySelectorAll(nfcIndicatorSelector)).toHaveLength(0);
		});

		it('should update indicators when a tag is reassigned', () => {
			assignedPaintIds.set(new Set<PaintId>(['citadel:B']));

			fixture.detectChanges();

			expect(getPaintButton('Paint A').querySelector(nfcIndicatorSelector)).toBeNull();

			expect(getPaintButton('Paint B').querySelector(nfcIndicatorSelector)).not.toBeNull();
		});

		it('should hide NFC indicators when association data is unavailable', () => {
			nfcAvailable.set(false);

			fixture.detectChanges();

			expect(element.querySelectorAll(nfcIndicatorSelector)).toHaveLength(0);
		});

		it('should restore NFC indicators when association data becomes available', () => {
			nfcAvailable.set(false);

			fixture.detectChanges();

			expect(element.querySelectorAll(nfcIndicatorSelector)).toHaveLength(0);

			nfcAvailable.set(true);

			fixture.detectChanges();

			expect(element.querySelectorAll(nfcIndicatorSelector)).toHaveLength(1);
		});

		it('should still select a paint with an NFC indicator', () => {
			getPaintButton('Paint A').click();

			fixture.detectChanges();

			expect(paintService.selectPaint).toHaveBeenCalledExactlyOnceWith(paints[1]);
		});

		it('should include the NFC association in the accessible button name', () => {
			const button = getPaintButton('Paint A');

			expect(button.getAttribute('aria-label')).toBe('Paint A, NFC-Tag zugeordnet');
		});
	});
});
