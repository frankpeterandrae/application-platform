import { resolve } from 'node:path';

import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { storybookAngularVitest } from '@storybook/angular-vite/vitest';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

const configDir = resolve(import.meta.dirname, '.storybook');
const workspace = resolve(import.meta.dirname, '../..');

export default defineConfig({
	root: import.meta.dirname,
	plugins: [storybookAngularVitest({ tsConfig: resolve(configDir, 'tsconfig.json') }), storybookTest({ configDir })],
	test: {
		browser: {
			enabled: true,
			headless: true,
			provider: playwright(),
			instances: [{ browser: 'chromium' }]
		},
		coverage: {
			provider: 'v8',
			allowExternal: true,
			include: [
				'**/libs/shared/ui-theme/src/lib/components/actions/button/button.component.ts',
				'**/libs/shared/ui-theme/src/lib/components/forms/input/input.component.ts'
			],
			reporter: ['text', 'html'],
			reportsDirectory: resolve(workspace, 'test-result/apps/ui-storybook/coverage')
		}
	}
});
