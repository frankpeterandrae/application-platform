import { expect, test } from '@playwright/test';

const variants = [
	{ story: 'default', snapshot: '- button "Save"' },
	{ story: 'with-icon', snapshot: '- button "Save"' },
	{ story: 'disabled', snapshot: '- button "Save" [disabled]' }
];

for (const { story, snapshot } of variants) {
	test(`button ARIA snapshot · ${story}`, async ({ page }) => {
		await page.goto(`/iframe.html?id=actions-button--${story}&viewMode=story`);
		await expect(page.locator('theme-button')).toMatchAriaSnapshot(snapshot);
	});
}
