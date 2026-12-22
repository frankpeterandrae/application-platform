/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { ScopedTranslationServiceInterface } from '@application-platform/interfaces';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';

import { storyText } from '../../../story-text';

import { LanguageToggleComponent } from './language-toggle.component';

/**
 * Storybook host demonstrating the application-wide
 * language state.
 */
@Component({
	selector: 'theme-language-toggle-story-host',
	imports: [LanguageToggleComponent],
	template: `
		<div class="fpa-flex fpa-flex-column fpa-gap-1">
			<theme-language-toggle />

			<p class="fpa-small">{{ text('Current language') }}: {{ language() }}</p>
		</div>
	`
})
class LanguageToggleStoryHostComponent {
	/** @ignore */
	protected readonly text = storyText('common');
	private readonly translationService = inject(ScopedTranslationServiceInterface);

	protected readonly language = this.translationService.currentLang;
}

const meta: Meta<LanguageToggleStoryHostComponent> = {
	title: 'Shared UI/Controls/Language Toggle',
	component: LanguageToggleStoryHostComponent,
	tags: ['autodocs'],
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: `
Toggles the active application language between German
and English using the shared translation service.

The active language is represented by a colored flag,
while the inactive language uses a monochrome flag.

## Import

\`\`\`typescript
import {
	LanguageToggleComponent
} from '@application-platform/shared-ui-theme';
\`\`\`

Add LanguageToggleComponent to the imports of your
Angular component.

## Requirements

The application must provide:

- Transloco with German and English translations.
- An implementation of ScopedTranslationServiceInterface.
- The shared theme translation scope.
- The shared SVG assets.

## Behavior

- Reads the current language from the shared translation service.
- Switches between German and English.
- Updates automatically when the application language changes.
- Does not require inputs or outputs.

## Accessibility

- Uses a native HTML button.
- Supports keyboard activation with Enter and Space.
- Announces the target language through a translated accessible name.
- Hides decorative flag icons from assistive technologies.
- Uses the shared theme focus indicator.

## Guidelines

- Place the language toggle in a consistently accessible location.
- Prefer the application header or navigation area.
- Use the shared translation service as the single source of truth.
- Do not maintain a separate language state.
			`
			},
			source: {
				language: 'html',
				code: '<theme-language-toggle />'
			}
		},
		controls: {
			disable: true
		}
	}
};

export default meta;

type Story = StoryObj<LanguageToggleStoryHostComponent>;

const switchToEnglish = /switch to english|zu englisch wechseln|auf englisch wechseln|sprache.*englisch/i;

const switchToGerman = /switch to german|zu deutsch wechseln|auf deutsch wechseln|sprache.*deutsch/i;

export const Default: Story = {};
export const German: Story = {
	globals: {
		language: 'de'
	}
};

export const English: Story = {
	globals: {
		language: 'en'
	}
};

type LanguageState = { caption: string; name: RegExp };
/** Match the active language and the accessible name of the opposite language. */
function languageStates(globals: Record<string, unknown>): { initial: LanguageState; next: LanguageState } {
	const german = { caption: 'Aktuelle Sprache: de', name: switchToEnglish };
	const english = { caption: 'Current language: en', name: switchToGerman };
	return globals['language'] === 'de' ? { initial: german, next: english } : { initial: english, next: german };
}

export const LanguageSwitch: Story = {
	play: async ({ canvas, userEvent, step, globals }) => {
		const { initial, next } = languageStates(globals);
		await step('Verify the toolbar language', async () => {
			await expect(await canvas.findByText(initial.caption)).toBeVisible();
		});
		await step('Switch the application language', async () => {
			await userEvent.click(await canvas.findByRole('button', { name: initial.name }));
			await expect(await canvas.findByText(next.caption)).toBeVisible();
		});
		await step('Restore the original language', async () => {
			await userEvent.click(await canvas.findByRole('button', { name: next.name }));
			await expect(await canvas.findByText(initial.caption)).toBeVisible();
			await expect(await canvas.findByRole('button', { name: initial.name })).toBeVisible();
		});
	}
};

export const KeyboardNavigation: Story = {
	play: async ({ canvas, userEvent, step, globals }) => {
		const { initial, next } = languageStates(globals);
		const button = await canvas.findByRole('button', { name: initial.name });
		await step('Focus the language toggle', async () => {
			await userEvent.tab();
			await expect(button).toHaveFocus();
		});
		await step('Switch languages using Enter', async () => {
			await userEvent.keyboard('{Enter}');
			await expect(await canvas.findByText(next.caption)).toBeVisible();
			await expect(await canvas.findByRole('button', { name: next.name })).toHaveFocus();
		});
		await step('Restore the original language using Space', async () => {
			await userEvent.keyboard(' ');
			await expect(await canvas.findByText(initial.caption)).toBeVisible();
			await expect(await canvas.findByRole('button', { name: initial.name })).toHaveFocus();
		});
		await step('Leave the language toggle', async () => {
			await userEvent.tab();
			await expect(button).not.toHaveFocus();
		});
	}
};
