/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, inject } from '@angular/core';
import { ScopedTranslationServiceInterface } from '@application-platform/interfaces';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';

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

			<p class="fpa-small">Current language: {{ language() }}</p>
		</div>
	`
})
class LanguageToggleStoryHostComponent {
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
				component:
					'Toggles the active application language between ' +
					'German and English using the shared translation ' +
					'service. The active language is represented by ' +
					'a colored flag, while the inactive language uses ' +
					'a monochrome flag. The accessible button name ' +
					'announces the target language. No inputs or ' +
					'outputs are required.'
			},
			source: {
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

export const LanguageSwitch: Story = {
	globals: {
		language: 'de'
	},
	play: async ({ canvas, userEvent, step }) => {
		await step('Verify the initial German language', async () => {
			await expect(canvas.getByText('Current language: de')).toBeVisible();

			await expect(
				await canvas.findByRole('button', {
					name: switchToEnglish
				})
			).toBeVisible();
		});

		await step('Switch the application language to English', async () => {
			await userEvent.click(
				await canvas.findByRole('button', {
					name: switchToEnglish
				})
			);

			await expect(await canvas.findByText('Current language: en')).toBeVisible();

			await expect(
				await canvas.findByRole('button', {
					name: switchToGerman
				})
			).toBeVisible();
		});

		await step('Switch the application language back to German', async () => {
			await userEvent.click(
				await canvas.findByRole('button', {
					name: switchToGerman
				})
			);

			await expect(await canvas.findByText('Current language: de')).toBeVisible();

			await expect(
				await canvas.findByRole('button', {
					name: switchToEnglish
				})
			).toBeVisible();
		});
	}
};

export const KeyboardNavigation: Story = {
	globals: {
		language: 'de'
	},
	play: async ({ canvas, userEvent, step }) => {
		const button = await canvas.findByRole('button', {
			name: switchToEnglish
		});

		await step('Focus the language toggle', async () => {
			await userEvent.tab();

			await expect(button).toHaveFocus();
		});

		await step('Switch to English using Enter', async () => {
			await userEvent.keyboard('{Enter}');

			await expect(await canvas.findByText('Current language: en')).toBeVisible();

			await expect(
				await canvas.findByRole('button', {
					name: switchToGerman
				})
			).toHaveFocus();
		});

		await step('Switch to German using Space', async () => {
			await userEvent.keyboard(' ');

			await expect(await canvas.findByText('Current language: de')).toBeVisible();

			await expect(
				await canvas.findByRole('button', {
					name: switchToEnglish
				})
			).toHaveFocus();
		});

		await step('Leave the language toggle', async () => {
			await userEvent.tab();

			await expect(button).not.toHaveFocus();
		});
	}
};
