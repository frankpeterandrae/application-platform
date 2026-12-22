/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ConnectionState } from '@application-platform/shared-websocket-client';
import { PAINT_SELECTOR_HOME_SLOT, PaintSelector } from '@application-platform/stream-suite-paint-selector';
import streamDeck, { type KeyAction } from '@elgato/streamdeck';

import type { PaintSelectorSettings } from '../paint-selector-settings';

import { CONNECT_SLOT, PaintSelectorButtonRenderer } from './paint-selector-button.renderer';
import { StreamOverlayClient } from './stream-overlay.client';

const STREAM_DECK_COLUMNS = 8;

interface VisibleAction {
	readonly action: KeyAction<PaintSelectorSettings>;
	readonly slotIndex: number;
}

/**
 * Coordinates all visible paint selector keys.
 */
export class PaintSelectorController {
	private readonly visibleActions = new Map<string, VisibleAction>();

	private readonly client = new StreamOverlayClient(
		(state) => this.changeState(state),
		() => this.refreshRecent()
	);
	private readonly buttonRenderer = new PaintSelectorButtonRenderer();

	private selector?: PaintSelector;

	private state: ConnectionState = 'disconnected';
	private generation = 0;
	private revision = 0;
	private retry?: ReturnType<typeof setTimeout>;
	private rendering = Promise.resolve();

	/** Cancel reconnect attempts and close the connection. */
	public stop(): void {
		this.client.stop();
	}

	private changeState(state: ConnectionState): void {
		this.state = state;
		this.generation++;
		clearTimeout(this.retry);
		this.selector = undefined;
		void this.render();
		if (state === 'connected') void this.synchronize(this.generation);
	}

	private async synchronize(generation: number): Promise<void> {
		try {
			const [brands, paints] = await Promise.all([this.client.getBrands(), this.client.getPaints()]);
			if (generation !== this.generation) return;
			let revision: number;
			let recentPaintIds;
			do {
				revision = this.revision;
				recentPaintIds = await this.client.getRecentPaints();
				if (generation !== this.generation) return;
			} while (revision !== this.revision);
			this.selector = new PaintSelector({ brands, paints: [...paints].sort((a, b) => a.sku.localeCompare(b.sku)), recentPaintIds });
			await this.render();
		} catch (error) {
			if (generation !== this.generation) return;
			streamDeck.logger.error('Failed to initialize Paint Selector: ' + String(error));
			this.retry = setTimeout(() => void this.synchronize(generation), 5000);
		}
	}

	private async refreshRecent(): Promise<void> {
		const revision = ++this.revision;
		const selector = this.selector;
		if (!selector) return;
		try {
			const ids = await this.client.getRecentPaints();
			if (selector !== this.selector || revision !== this.revision) return;
			selector.updateRecentPaints(ids);
			await this.render();
		} catch {
			if (selector === this.selector && revision === this.revision) this.changeState('connected');
		}
	}

	/**
	 * Registers a visible Stream Deck key.
	 *
	 * @param id The action context ID.
	 * @param action The key action instance.
	 * @param row The key row.
	 * @param column The key column.
	 */
	public register(id: string, action: KeyAction<PaintSelectorSettings>, row: number, column: number): void {
		this.visibleActions.set(id, {
			action,
			slotIndex: row * STREAM_DECK_COLUMNS + column
		});
	}

	/**
	 * Removes a key that is no longer visible.
	 *
	 * @param id The action context ID.
	 */
	public unregister(id: string): void {
		this.visibleActions.delete(id);
	}

	/**
	 * Renders the current state of the paint selector on the Stream Deck.
	 *
	 * @param id The action ID of the Stream Deck key to render.
	 */
	public async press(id: string): Promise<void> {
		const visibleAction = this.visibleActions.get(id);

		if (!visibleAction) {
			return;
		}

		if (visibleAction.slotIndex === PAINT_SELECTOR_HOME_SLOT && !this.selector) {
			await streamDeck.profiles.switchToProfile(visibleAction.action.device.id);

			return;
		}

		if (!this.selector) {
			if (visibleAction.slotIndex === CONNECT_SLOT) {
				if (this.state === 'disconnected' || this.state === 'stopped') this.client.start();
				else this.stop();
			}
			return;
		}

		const result = this.selector.press(visibleAction.slotIndex);

		switch (result.type) {
			case 'paint-selected':
				this.client.selectPaint(result.paint);
				break;

			case 'clear':
				this.client.clearPaint();
				break;

			case 'home':
				await streamDeck.profiles.switchToProfile(visibleAction.action.device.id);
				return;

			case 'none':
				break;
		}

		await this.render();
	}

	/**
	 * Updates all currently visible keys.
	 */
	public render(): Promise<void> {
		this.rendering = this.rendering
			.then(() => this.renderVisible())
			.catch((error) => {
				streamDeck.logger.error(String(error));
			});
		return this.rendering;
	}

	private async renderVisible(): Promise<void> {
		if (!this.selector) {
			await this.renderOffline();

			return;
		}

		const slots = this.selector.slots;

		await Promise.all(
			[...this.visibleActions.values()].map(async ({ action, slotIndex }) => {
				const slot = slots[slotIndex];

				const view = this.buttonRenderer.render(slot.button);

				await Promise.all([action.setTitle(''), action.setImage(view.image)]);
			})
		);
	}

	private async renderOffline(): Promise<void> {
		await Promise.all(
			[...this.visibleActions.values()].map(async ({ action, slotIndex }) => {
				const view = this.buttonRenderer.renderOffline(slotIndex, this.state);

				await Promise.all([action.setTitle(''), action.setImage(view.image)]);
			})
		);
	}
}
