/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import {
	type AfterViewInit,
	type OnChanges,
	type OnDestroy,
	type SimpleChanges,
	Component,
	computed,
	DOCUMENT,
	ElementRef,
	inject,
	input,
	signal
} from '@angular/core';
import { Scopes } from '@application-platform/shared-angular';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { FastSvgComponent } from '@push-based/ngx-fast-svg';

import { IconDefinition } from '../../../enums';
import { i18nTextModules } from '../../../i18n/i18n';

enum ImageState {
	Idle = 'idle',
	Loading = 'loading',
	Loaded = 'loaded',
	Error = 'error'
}
/**
 * Lazily loads an image and swaps in a placeholder while it is not visible or fails to load.
 */
@Component({
	selector: 'theme-image-loader',
	imports: [FastSvgComponent],
	providers: [provideTranslocoScope(Scopes.THEME)],
	templateUrl: './image-loader.component.html',
	styleUrl: './image-loader.component.scss',
	host: {
		class: 'fpa-grid-column-1 fpa-min-width-0'
	}
})
export class ImageLoaderComponent implements OnChanges, AfterViewInit, OnDestroy {
	private readonly elementRef = inject(ElementRef<HTMLElement>);
	private readonly document = inject<Document>(DOCUMENT);

	public readonly src = input.required<string>();
	public readonly alt = input.required<string>();
	protected readonly isDecorative = computed(() => !this.alt().trim());

	protected readonly loadingLabel = translateSignal(i18nTextModules['shared-ui-theme'].ImageLoader.lbl.Loading);

	protected readonly errorLabel = translateSignal(i18nTextModules['shared-ui-theme'].ImageLoader.lbl.LoadError);

	protected readonly errorIcon = IconDefinition.ERROR;
	protected readonly ImageState = ImageState;
	protected readonly state = signal(ImageState.Idle);

	protected readonly activeSources = computed(() => {
		const state = this.state();

		return state === ImageState.Loading || state === ImageState.Loaded ? [this.src().trim()] : [];
	});

	protected readonly imageSizes = `
		(max-width: 600px) 480px,
		(max-width: 900px) 768px,
		1200px
	`.trim();

	private readonly standardWidths = [480, 768, 1200];
	private observer?: IntersectionObserver;
	private inRange = false;

	protected readonly imageSrcSet = computed<string | null>(() => {
		const src = this.src().trim();

		if (!src) {
			return null;
		}

		let url: URL;

		try {
			url = new URL(src, this.document.baseURI);
		} catch {
			return null;
		}

		if (url.protocol !== 'http:' && url.protocol !== 'https:') {
			return null;
		}

		const pathname = url.pathname;
		const extensionIndex = pathname.lastIndexOf('.');
		const fileNameIndex = pathname.lastIndexOf('/') + 1;

		if (extensionIndex <= fileNameIndex || extensionIndex === pathname.length - 1) {
			return null;
		}

		const imagePath = pathname.slice(0, extensionIndex);
		const extension = pathname.slice(extensionIndex);

		return this.standardWidths
			.map((width) => {
				url.pathname = `${imagePath}-${width}w${extension}`;

				return `${url.href} ${width}w`;
			})
			.join(', ');
	});

	ngOnChanges(changes: SimpleChanges<ImageLoaderComponent>): void {
		if (changes.src && (changes.src.isFirstChange() || changes.src.previousValue.trim() !== this.src().trim())) {
			this.state.set(this.inRange && this.src().trim() ? ImageState.Loading : ImageState.Idle);
		}
	}

	ngAfterViewInit(): void {
		this.observer = new IntersectionObserver(
			(entries) => {
				this.inRange = entries.at(-1)?.isIntersecting ?? false;

				if (this.inRange && this.state() === ImageState.Idle && this.src().trim()) {
					this.state.set(ImageState.Loading);
				}
			},
			{
				rootMargin: '50px',
				threshold: 0.01
			}
		);

		this.observer.observe(this.elementRef.nativeElement);
	}

	ngOnDestroy(): void {
		this.observer?.disconnect();
	}

	protected onLoad(): void {
		if (this.state() === ImageState.Loading) {
			this.state.set(ImageState.Loaded);
		}
	}

	protected onError(): void {
		this.state.set(ImageState.Error);
	}
}
