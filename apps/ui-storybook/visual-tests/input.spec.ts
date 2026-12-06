import { expect, test } from '@playwright/test';

const variants = [
	{ story: 'default', aria: '- textbox "Search"' },
	{ story: 'filled-with-icon', aria: '- textbox "Search": Watercolour' },
	{ story: 'disabled', aria: '- textbox "Search" [disabled]' }
];

for (const { story, aria } of variants) {
	test(`input ARIA snapshot · ${story}`, async ({ page }) => {
		await page.goto(`/iframe.html?id=forms-input--${story}&viewMode=story`);
		await expect(page.getByTestId('input-example')).toMatchAriaSnapshot(aria);
	});
}

for (const { story, mode } of [
	{ story: 'default', mode: 'light' },
	{ story: 'filled-with-icon', mode: 'light' },
	{ story: 'disabled', mode: 'light' },
	{ story: 'default', mode: 'dark' }
]) {
	test(`input screenshot · ${story}-${mode}`, async ({ page }) => {
		await page.goto(`/iframe.html?id=forms-input--${story}&viewMode=story&globals=appTheme:homepage;themeMode:${mode}`);

		const example = page.getByTestId('input-example');
		const input = example.getByRole('textbox', { name: 'Search', exact: true });
		await expect(input).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('data-theme-mode', mode);
		if (story === 'filled-with-icon') {
			await expect(input).toHaveValue('Watercolour');
			await expect(input).not.toBeFocused();
			await expect(example.locator('svg')).toBeVisible();
		}

		await expect(example).toHaveScreenshot(`${story}-${mode}.png`, { animations: 'disabled' });
	});
}
