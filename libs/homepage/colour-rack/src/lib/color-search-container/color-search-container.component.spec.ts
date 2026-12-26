/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';

import asset from '../../assets/colors.json';
import { setupTestingModule } from '../../test-setup';
import type { Color } from '../models/color.model';
import { ColorService } from '../services/color.service';

import { ColorSearchContainerComponent } from './color-search-container.component';

describe('ColorSearchContainerComponent', () => {
	let fixture: ComponentFixture<ColorSearchContainerComponent>;
	const request = vi.fn<ColorService['getColors']>();
	const updateTag = vi.fn();
	const setTitle = vi.fn();

	function createPaints(count: number): Color[] {
		return Array.from({ length: count }, (_, index) => ({
			name: `Paint ${index}`,
			sku: String(index),
			alternativeNames: [],
			type: 'M',
			mainColor: '#123456'
		}));
	}

	function render(): void {
		fixture = TestBed.createComponent(ColorSearchContainerComponent);
		fixture.detectChanges();
	}

	function tiles(): HTMLButtonElement[] {
		return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.color-tile'));
	}

	function search(value: string): void {
		const input = (fixture.nativeElement as HTMLElement).querySelectorAll('input')[0];
		input.value = value;
		input.dispatchEvent(new Event('input'));
		fixture.detectChanges();
	}

	beforeEach(async () => {
		request.mockReset();
		await setupTestingModule({
			imports: [ColorSearchContainerComponent],
			providers: [
				{ provide: ColorService, useValue: { getColors: request } },
				{ provide: Meta, useValue: { updateTag } },
				{ provide: Title, useValue: { setTitle } }
			]
		});
	});

	it('orders paints by rack position and preserves positions when sorting or filtering', async () => {
		const [first, second, third, unplaced] = createPaints(4);
		const paint = { ...third, sku: 'abc123', row: 4, column: 1 };
		request.mockReturnValue(of([unplaced, paint, { ...first, row: 1, column: 2 }, { ...second, row: 1, column: 1 }]));
		render();

		expect(tiles().map((tile) => tile.querySelector('strong')?.textContent)).toEqual([
			second.name,
			first.name,
			paint.name,
			unplaced.name
		]);
		expect(tiles()[0].textContent).toContain('1  -  1');

		await fixture.whenStable();
		const [sort] = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('theme-select [role=combobox]');
		sort.click();
		fixture.detectChanges();

		const [, nameOrder] = document.querySelectorAll<HTMLButtonElement>('.cdk-overlay-container [role=option]');
		nameOrder.click();
		fixture.detectChanges();

		expect(tiles()[0].textContent).toContain(first.name);

		search(`  ${paint.sku.toUpperCase()}  `);
		expect(tiles().map((tile) => tile.textContent)).toEqual([expect.stringContaining('4  -  1')]);

		search('');
		expect(tiles()[0].textContent).toContain(first.name);
		expect(request).toHaveBeenCalledOnce();
	});

	it('finds alternative names and barcodes and handles zero results', () => {
		const color: Color = {
			name: 'Blue',
			sku: '001',
			alternativeNames: ['Azure (GW)'],
			barcode: '012345',
			type: 'M',
			mainColor: '#123456'
		};
		request.mockReturnValue(of([color]));
		render();

		search('  AZURE ');
		expect(tiles()[0].textContent).toContain('Blue');
		search('012345');
		expect(tiles()).toHaveLength(1);
		search('red');
		expect(tiles()).toHaveLength(0);
		expect(fixture.nativeElement.querySelector('output')).toBeTruthy();
		expect(color).not.toHaveProperty('row');
	});

	it('renders at most 48 tiles for a catalog of 2,401 paints', () => {
		request.mockReturnValue(of(createPaints(2401)));
		render();

		expect(tiles()).toHaveLength(48);
		const root = fixture.nativeElement as HTMLElement;
		expect(root.querySelector('theme-pagination')?.textContent).toContain('1 / 51');
	});

	it('reaches the last page from the bottom controls and resets paging when searching', () => {
		request.mockReturnValue(of(createPaints(49)));
		render();

		const root = fixture.nativeElement as HTMLElement;
		const [bottomPrevious, bottomNext] = root.querySelectorAll<HTMLButtonElement>('theme-pagination:last-child button');
		const [, topNext] = root.querySelectorAll<HTMLButtonElement>('theme-pagination:first-of-type button');
		expect(bottomPrevious.disabled).toBe(true);

		bottomNext.click();
		fixture.detectChanges();
		expect(tiles()).toHaveLength(1);
		expect(tiles()[0].textContent).toContain('Paint 48');
		expect(document.activeElement).toBe(root.querySelector('output'));
		expect(bottomPrevious.disabled).toBe(false);
		expect(bottomNext.disabled).toBe(true);
		expect(topNext.disabled).toBe(true);

		bottomPrevious.click();
		fixture.detectChanges();
		expect(tiles()[0].textContent).toContain('Paint 0');

		topNext.click();
		fixture.detectChanges();
		search('paint 12');
		expect(tiles()).toHaveLength(1);
		expect(tiles()[0].textContent).toContain('Paint 12');
	});

	it('shows loading and error states and retries the asset request', () => {
		const pending = new Subject<Color[]>();
		request.mockReturnValueOnce(pending).mockReturnValueOnce(of(asset as Color[]));
		render();

		expect(fixture.nativeElement.querySelector('output')).toBeTruthy();
		pending.error(new Error('load failed'));
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('[role=alert]')).toBeTruthy();
		(fixture.nativeElement as HTMLElement).querySelectorAll('button')[0].click();
		fixture.detectChanges();

		expect(tiles().length).toBeGreaterThan(0);
		expect(request).toHaveBeenCalledTimes(2);
	});

	it('sets the page metadata', () => {
		request.mockReturnValue(of([]));
		render();

		expect(setTitle).toHaveBeenCalledWith('Frank-Peter Andrä - Color rack of frankpeterandrae.de');
		expect(updateTag).toHaveBeenCalledWith({
			name: 'description',
			content:
				"Discover Duncan Rhodes' worlds of color: Search, select and learn details about Two Thin Coats colors in an interactive grid."
		});
	});
});
