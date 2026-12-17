/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { computed, inject, Pipe, type PipeTransform, type Signal } from '@angular/core';
import { translateObjectSignal, TranslocoService } from '@jsverse/transloco';

type Catalog = Partial<Record<string, Record<string, string>>>;
type TranslateText = {
	(value: string): string;
	(value: string | undefined): string | undefined;
};
type Buttons = { buttonText: string }[];

/** Map English control defaults to the current language without changing Storybook args. */
export function storyText(group: string): TranslateText {
	const english = inject(TranslocoService).translateObject<Catalog>('storybook', {}, 'en');
	const active = translateObjectSignal('storybook');
	const labels = computed(() => {
		const result = new Map<string, string>();
		const current = active() as Catalog;
		for (const section of new Set(['common', 'forms', group])) {
			for (const [key, value] of Object.entries(english[section] ?? {})) {
				result.set(value, current[section]?.[key] ?? value);
			}
		}
		return result;
	});
	function text(value: string): string;
	function text(value: string | undefined): string | undefined;
	/** Keep custom control values and omitted inputs intact. */
	function text(value: string | undefined): string | undefined {
		return value === undefined ? value : (labels().get(value) ?? value);
	}
	return text;
}

/** Translate only presentation fields on components rendered without a story host. */
@Pipe({ name: 'storyText', pure: false })
export class StoryTextPipe implements PipeTransform {
	private readonly text = storyText('status');

	private source?: Buttons;
	private translated?: Signal<Buttons>;
	/** Preserve button callbacks and avoid rebuilding the array on each change detection pass. */
	public transform(value: string | undefined | Buttons): string | undefined | Buttons {
		if (!Array.isArray(value)) return this.text(value);
		if (this.source !== value) {
			this.source = value;
			this.translated = computed(() => value.map((button) => ({ ...button, buttonText: this.text(button.buttonText) })));
		}
		return this.translated?.();
	}
}
/** Assert the exact accessible name for the toolbar language. */
export function expectedText(globals: Record<string, unknown>): (english: string, german: string) => string {
	return (english: string, german: string): string => (globals['language'] === 'de' ? german : english);
}
