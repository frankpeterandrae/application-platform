/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { type FocusTrap, FocusTrapFactory } from '@angular/cdk/a11y';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { afterNextRender, computed, DestroyRef, DOCUMENT, inject, Injectable, Injector, signal } from '@angular/core';

import { DialogComponent } from './dialog/dialog.component';
import type { DialogConfig } from './dialog-config.model';
import { DialogRef } from './dialog-ref';
import { DialogCloseReason } from './dialog-result.model';
import { DIALOG_HUB_CONFIG, DIALOG_HUB_DATA } from './dialog-tokens';
import { DialogType } from './dialog-type.enum';

type FormConfig<TData, TResult> = DialogConfig<TData, TResult> & {
	readonly type: DialogType.FORM;
};

type MessageConfig<TData> = DialogConfig<TData, void> & {
	readonly type: Exclude<DialogType, DialogType.FORM>;
};

interface StackEntry {
	readonly ref: Pick<DialogRef, 'id' | 'cancel' | 'close'>;
	readonly overlay: OverlayRef;
	readonly trap: FocusTrap;
	restore: HTMLElement | null;
}

/**
 * Manages dialog overlays, stacking order and focus restoration.
 */
@Injectable({
	providedIn: 'root'
})
export class DialogHubService {
	private readonly document = inject(DOCUMENT);
	private readonly injector = inject(Injector);
	private readonly overlay = inject(Overlay);
	private readonly traps = inject(FocusTrapFactory);

	private readonly scroll = this.overlay.scrollStrategies.block();

	private readonly stack: StackEntry[] = [];
	private readonly count = signal(0);

	private nextId = 0;

	/**
	 * Number of currently open dialogs.
	 */
	public readonly openCount = this.count.asReadonly();

	/**
	 * Indicates whether at least one dialog is open.
	 */
	public readonly hasOpenDialogs = computed(() => this.openCount() > 0);

	constructor() {
		inject(DestroyRef).onDestroy(() => this.closeAll());
	}

	/**
	 * Opens a form dialog with a typed result.
	 *
	 * @param config Form dialog configuration.
	 * @returns Reference controlling the dialog.
	 */
	public open<TData = undefined, TResult = void>(config: FormConfig<TData, TResult>): DialogRef<TResult>;

	/**
	 * Opens a message or confirmation dialog.
	 *
	 * @param config Message dialog configuration.
	 * @returns Reference controlling the dialog.
	 */
	public open<TData = undefined>(config: MessageConfig<TData>): DialogRef<void>;

	public open<TData, TResult>(config: FormConfig<TData, TResult> | MessageConfig<TData>): DialogRef<TResult> | DialogRef<void> {
		const id = `theme-dialog-${this.nextId++}`;
		const cleanup = (): void => this.remove(id);

		const ref =
			config.type === DialogType.FORM
				? new DialogRef<TResult>(id, config.actions ?? {}, cleanup)
				: new DialogRef<void>(id, config.actions ?? {}, cleanup, () => undefined);

		const active = this.document.activeElement;

		const overlay = this.overlay.create({
			hasBackdrop: true,
			backdropClass: 'dark-backdrop',
			panelClass: 'dialog-panel',
			positionStrategy: this.overlay.position().global().centerHorizontally().centerVertically(),
			width: config.width ?? (config.type === DialogType.FORM ? '48rem' : '30rem'),
			maxWidth: config.maxWidth ?? '90vw',
			maxHeight: config.maxHeight ?? '90dvh'
		});

		const entry: StackEntry = {
			ref,
			overlay,
			trap: this.traps.create(overlay.overlayElement, true),
			restore: active instanceof HTMLElement ? active : null
		};

		this.stack.push(entry);

		try {
			if (this.stack.length === 1) {
				this.scroll.enable();
			}

			const injector = Injector.create({
				parent: this.injector,
				providers: [
					{
						provide: DIALOG_HUB_CONFIG,
						useValue: config
					},
					{
						provide: DIALOG_HUB_DATA,
						useValue: config.data
					},
					{
						provide: DialogRef,
						useValue: ref
					}
				]
			});

			overlay.attach(new ComponentPortal(DialogComponent, null, injector));

			if (ref.isClosed) {
				return ref;
			}

			entry.trap.attachAnchors();

			this.syncStack();

			this.bindEvents(entry, config.closeOnEscape !== false, config.closeOnBackdrop ?? config.type !== DialogType.FORM);

			afterNextRender(
				() => {
					if (this.stack.at(-1) === entry) {
						this.focus(entry);
					}
				},
				{ injector: this.injector }
			);

			return ref;
		} catch (error) {
			ref.close();
			throw error;
		}
	}

	/**
	 * Closes all currently registered dialogs in reverse opening order.
	 */
	public closeAll(): void {
		for (const entry of [...this.stack].reverse()) {
			entry.ref.close();
		}
	}

	private bindEvents(entry: StackEntry, escape: boolean, backdrop: boolean): void {
		entry.overlay.keydownEvents().subscribe((event) => {
			if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || this.stack.at(-1) !== entry) {
				return;
			}

			event.preventDefault();
			event.stopPropagation();

			if (escape && !event.repeat) {
				entry.ref.cancel(DialogCloseReason.ESCAPE);
			}
		});

		entry.overlay.backdropClick().subscribe(() => {
			if (backdrop && this.stack.at(-1) === entry) {
				entry.ref.cancel(DialogCloseReason.BACKDROP);
			}
		});
	}

	private syncStack(): void {
		this.count.set(this.stack.length);

		const top = this.stack.at(-1);

		for (const entry of this.stack) {
			entry.overlay.hostElement.inert = entry !== top;
			entry.trap.enabled = entry === top;
		}

		if (!top) {
			this.scroll.disable();
		}
	}

	private remove(id: string): void {
		const index = this.stack.findIndex((entry) => entry.ref.id === id);

		if (index < 0) {
			return;
		}

		const wasTop = index === this.stack.length - 1;
		const [entry] = this.stack.splice(index, 1);

		for (const other of this.stack) {
			if (entry.overlay.overlayElement.contains(other.restore)) {
				other.restore = entry.restore;
			}
		}

		const previous = this.stack.at(-1);

		try {
			entry.trap.destroy();
			entry.overlay.dispose();
		} finally {
			this.syncStack();

			if (wasTop && previous === this.stack.at(-1)) {
				const target = entry.restore;

				if (target?.isConnected && (!previous || previous.overlay.overlayElement.contains(target))) {
					target.focus({ preventScroll: true });
				}

				if (previous) {
					this.focus(previous);
				}
			}
		}
	}

	private focus(entry: StackEntry): void {
		const pane = entry.overlay.overlayElement;

		if (!pane.contains(this.document.activeElement) && !entry.trap.focusInitialElement()) {
			pane.tabIndex = -1;
			pane.focus({ preventScroll: true });
		}
	}
}
