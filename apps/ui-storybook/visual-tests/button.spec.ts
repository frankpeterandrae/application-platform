import { expect, test } from '@playwright/test';

const cases = [
	{ story: 'default', mode: 'light', snapshot: 'default-light' },
	{ story: 'with-icon', mode: 'light', snapshot: 'with-icon-light' },
	{ story: 'disabled', mode: 'light', snapshot: 'disabled-light' },
	{ story: 'default', mode: 'dark', snapshot: 'default-dark' }
];

for (const { story, mode, snapshot } of cases) {
	test(snapshot, async ({ page }) => {
		await page.goto(`/iframe.html?id=actions-button--${story}&viewMode=story&globals=appTheme:homepage;themeMode:${mode}`);

		const button = page.getByRole('button', { name: 'Save', exact: true });
		await expect(button).toBeVisible();
		await expect(page.locator('html')).toHaveAttribute('data-theme-mode', mode);
		if (story === 'with-icon') {
			await expect(button.locator('svg')).toBeVisible();
		}

		await expect(button).toHaveScreenshot(`${snapshot}.png`, { animations: 'disabled' });
	});
}
