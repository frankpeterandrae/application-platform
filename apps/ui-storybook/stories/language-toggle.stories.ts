import { LanguageToggleComponent } from '@application-platform/shared/ui-theme';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';

export default {
	title: 'Controls/Language toggle',
	component: LanguageToggleComponent,
	parameters: { docs: { source: { language: 'html', code: '<theme-language-toggle />' } } }
} satisfies Meta<LanguageToggleComponent>;

export const German: StoryObj<LanguageToggleComponent> = {};

export const SwitchLanguage: StoryObj<LanguageToggleComponent> = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Zu Englisch wechseln' }));
		await expect(await canvas.findByRole('button', { name: 'Switch to German' })).toBeVisible();
	}
};
