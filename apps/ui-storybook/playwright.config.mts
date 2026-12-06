import { workspaceRoot } from '@nx/devkit';
import { defineConfig, devices } from '@playwright/test';

const port = 6007;
const previewURL = process.env['UI_STORYBOOK_TEST_URL'];
const baseURL = previewURL ?? `http://127.0.0.1:${port}`;

export default defineConfig({
	testDir: './visual-tests',
	outputDir: '../../test-result/apps/ui-storybook/visual-tests',
	reporter: [['list'], ['html', { outputFolder: '../../test-result/apps/ui-storybook/visual-report', open: 'never' }]],
	updateSnapshots: 'none',
	use: {
		...devices['Desktop Chrome'],
		baseURL,
		deviceScaleFactor: 1,
		reducedMotion: 'reduce',
		viewport: { width: 800, height: 600 }
	},
	webServer: previewURL
		? undefined
		: {
				command: 'npm run nx -- run ui-storybook:serve-static',
				cwd: workspaceRoot,
				url: `${baseURL}/iframe.html`,
				timeout: 120_000
			}
});
