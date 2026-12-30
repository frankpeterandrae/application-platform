/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

/**
 * Simulates ResizeObserver notifications for layout-dependent tests.
 */
export class ResizeObserverMock {
	private static readonly observers = new Map<Element, ResizeObserverMock>();

	constructor(private readonly callback: ResizeObserverCallback) {}

	/** Registers the element for simulated resize notifications. */
	public observe(element: Element): void {
		ResizeObserverMock.observers.set(element, this);
	}

	/** Stops observing all elements registered by this instance. */
	public disconnect(): void {
		for (const [element, observer] of ResizeObserverMock.observers) {
			if (observer === this) {
				ResizeObserverMock.observers.delete(element);
			}
		}
	}

	/** Delivers a resize notification with the given dimensions in pixels. */
	public static resize(element: Element, contentWidth: number, borderWidth = contentWidth): void {
		const entry = {
			target: element,
			contentRect: new DOMRect(0, 0, contentWidth, 40),
			borderBoxSize: [{ inlineSize: borderWidth, blockSize: 40 }]
		} as unknown as ResizeObserverEntry;

		ResizeObserverMock.notify(element, [entry]);
	}

	/** Delivers custom resize notifications to the registered observer. */
	public static notify(element: Element, entries: ResizeObserverEntry[]): void {
		const observer = ResizeObserverMock.observers.get(element);

		if (!observer) {
			throw new Error('Element is not observed.');
		}

		observer.callback(entries, observer as unknown as ResizeObserver);
	}

	/** Reports whether an observer is registered for the element. */
	public static isObserved(element: Element): boolean {
		return ResizeObserverMock.observers.has(element);
	}

	/** Clears all registrations between tests. */
	public static reset(): void {
		ResizeObserverMock.observers.clear();
	}
}
