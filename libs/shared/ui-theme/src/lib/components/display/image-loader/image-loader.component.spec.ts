/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';

import { ImageLoaderComponent } from './image-loader.component';

let intersectionCallback: IntersectionObserverCallback | undefined;

const observe = vi.fn();
const disconnect = vi.fn();

/**
 * Provides controlled intersection events for image loading tests.
 */
class MockIntersectionObserver {
	constructor(callback: IntersectionObserverCallback) {
		intersectionCallback = callback;
	}

	public observe = observe;
	public disconnect = disconnect;
}

function triggerIntersection(isIntersecting: boolean): void {
	if (!intersectionCallback) {
		throw new Error('IntersectionObserver callback was not initialized.');
	}

	intersectionCallback(
		[
			{
				isIntersecting
			} as IntersectionObserverEntry
		],
		{} as IntersectionObserver
	);
}

describe('ImageLoaderComponent', () => {
	let fixture: ComponentFixture<ImageLoaderComponent>;

	beforeEach(async () => {
		vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

		observe.mockClear();
		disconnect.mockClear();
		intersectionCallback = undefined;

		await setupTestingModule({
			imports: [ImageLoaderComponent]
		});

		fixture = TestBed.createComponent(ImageLoaderComponent);

		fixture.componentRef.setInput('src', '/image.jpg');
		fixture.componentRef.setInput('alt', 'Test Image');

		fixture.detectChanges();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	function enterViewport(): HTMLImageElement {
		triggerIntersection(true);
		fixture.detectChanges();

		const image = fixture.nativeElement.querySelector('img') as HTMLImageElement | null;

		if (!image) {
			throw new Error('Expected an image after entering the viewport.');
		}

		return image;
	}

	it('should defer both image sources until entering the viewport', () => {
		expect(observe).toHaveBeenCalledExactlyOnceWith(fixture.nativeElement);
		expect(fixture.nativeElement.querySelector('img')).toBeNull();

		triggerIntersection(false);
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img, .fpa-spinner')).toBeNull();

		const image = enterViewport();

		expect(image.getAttribute('src')).toBe('/image.jpg');
		expect(image.getAttribute('aria-hidden')).toBe('true');
		expect(fixture.nativeElement.querySelector('.fpa-spinner')).not.toBeNull();
	});

	it('should preserve the loaded image when leaving the viewport', () => {
		const image = enterViewport();

		image.dispatchEvent(new Event('load'));
		fixture.detectChanges();

		triggerIntersection(false);
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img')).toBe(image);
		expect(image.hasAttribute('aria-hidden')).toBe(false);
		expect(image.alt).toBe('Test Image');

		expect(image.classList.contains('loaded')).toBe(true);
		expect(fixture.nativeElement.querySelector('.fpa-spinner')).toBeNull();

		fixture.componentRef.setInput('src', '/next.jpg');
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img')).toBeNull();
		expect(enterViewport().getAttribute('src')).toBe('/next.jpg');
	});

	it('should stop after an error and retry only for a new source', () => {
		enterViewport().dispatchEvent(new Event('error'));
		fixture.detectChanges();

		triggerIntersection(false);
		triggerIntersection(true);
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img, .fpa-spinner')).toBeNull();

		fixture.componentRef.setInput('src', '/next.jpg');
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('/next.jpg');
	});

	it.each(['load', 'error'])('should ignore %s from a replaced image', (eventName) => {
		const previous = enterViewport();

		fixture.componentRef.setInput('src', '/next.jpg');
		fixture.detectChanges();

		const current = fixture.nativeElement.querySelector('img') as HTMLImageElement;

		expect(current).not.toBe(previous);

		previous.dispatchEvent(new Event(eventName));
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img')).toBe(current);
		expect(fixture.nativeElement.querySelector('.fpa-spinner')).not.toBeNull();
	});

	it('should generate responsive image sources', () => {
		const image = enterViewport();

		const srcset = image.getAttribute('srcset');

		expect(srcset).toContain('/image-480w.jpg 480w');
		expect(srcset).toContain('/image-768w.jpg 768w');
		expect(srcset).toContain('/image-1200w.jpg 1200w');
	});

	it('should return to idle when the source is cleared', () => {
		enterViewport();

		fixture.componentRef.setInput('src', '');
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img, .fpa-spinner')).toBeNull();
	});

	it('should disconnect the observer when destroyed', () => {
		fixture.destroy();

		expect(disconnect).toHaveBeenCalledOnce();
	});

	it('should preserve the origin, query parameters and fragment of responsive image sources', () => {
		fixture.componentRef.setInput('src', 'https://cdn.example.com/images/example.jpg?v=2#preview');
		fixture.detectChanges();

		const image = enterViewport();

		expect(image.getAttribute('srcset')).toBe(
			[
				'https://cdn.example.com/images/example-480w.jpg?v=2#preview 480w',
				'https://cdn.example.com/images/example-768w.jpg?v=2#preview 768w',
				'https://cdn.example.com/images/example-1200w.jpg?v=2#preview 1200w'
			].join(', ')
		);
	});

	it.each(['/image', '/images/v1.2/example', 'data:image/png;base64,AA==', 'https://['])('should omit srcset for %s', (src) => {
		fixture.componentRef.setInput('src', src);
		fixture.detectChanges();

		expect(enterViewport().getAttribute('srcset')).toBeNull();
	});

	it('should update the error message when the language changes', async () => {
		const status = fixture.nativeElement.querySelector('[role="status"]') as HTMLElement;
		const image = enterViewport();

		await fixture.whenStable();
		fixture.detectChanges();

		expect(status.textContent).toContain('Loading image…');

		image.dispatchEvent(new Event('error'));
		fixture.detectChanges();

		expect(status.textContent).toContain('The image could not be loaded.');

		TestBed.inject(TranslocoService).setActiveLang('de');

		await fixture.whenStable();
		fixture.detectChanges();

		expect(status.textContent).toContain('Das Bild konnte nicht geladen werden.');
		expect(status.textContent).toContain('Test Image');
	});

	it('should keep decorative images silent during loading and failure', () => {
		const host = fixture.nativeElement as HTMLElement;

		fixture.componentRef.setInput('alt', '   ');
		fixture.detectChanges();

		const image = enterViewport();

		expect(image.getAttribute('alt')).toBe('');
		expect(host.querySelector('[role="status"]')).toBeNull();
		expect(host.textContent).toMatch(/^\s*$/);

		image.dispatchEvent(new Event('error'));
		fixture.detectChanges();

		expect(host.querySelector('[role="status"]')).toBeNull();
		expect(host.textContent).toMatch(/^\s*$/);
	});

	it('should preserve the loaded image when only surrounding whitespace changes', () => {
		const image = enterViewport();

		image.dispatchEvent(new Event('load'));
		fixture.detectChanges();

		expect(image.classList.contains('loaded')).toBe(true);

		fixture.componentRef.setInput('src', '  /image.jpg  ');
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('img')).toBe(image);
		expect(fixture.nativeElement.querySelector('.fpa-spinner')).toBeNull();
	});
});
