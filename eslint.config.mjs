/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

// eslint.config.mjs
import nx from '@nx/eslint-plugin';
import prettier from 'eslint-config-prettier';
import importX from 'eslint-plugin-import-x';
import jsdoc from 'eslint-plugin-jsdoc';
import unusedImports from 'eslint-plugin-unused-imports';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

const platformConstraints = [{
	sourceTag: 'platform:browser',
	onlyDependOnLibsWithTags: ['platform:browser', 'platform:agnostic']
	},
	{
		sourceTag: 'platform:node',
		onlyDependOnLibsWithTags: ['platform:node', 'platform:agnostic']
	},
	{
		sourceTag: 'platform:nestjs',
		onlyDependOnLibsWithTags: ['platform:nestjs', 'platform:agnostic']
	},
	{
		sourceTag: 'platform:agnostic',
		onlyDependOnLibsWithTags: ['platform:agnostic']
	},
];
const scopeConstraints = [
	{
		sourceTag: 'scope:z21-suite',
		onlyDependOnLibsWithTags: ['scope:z21-suite', 'scope:shared']
	},
	{
		sourceTag: 'scope:homepage',
		onlyDependOnLibsWithTags: ['scope:homepage', 'scope:shared']
	},
	{
		sourceTag: 'scope:stream-suite',
		onlyDependOnLibsWithTags: ['scope:stream-suite', 'scope:shared']
	},
	{
		sourceTag: 'scope:starmap',
		onlyDependOnLibsWithTags: ['scope:starmap', 'scope:shared']
	},
	{
		sourceTag: 'scope:yamaha',
		onlyDependOnLibsWithTags: ['scope:yamaha', 'scope:shared']
	},
	{
		sourceTag: 'scope:shared',
		onlyDependOnLibsWithTags: ['scope:shared']
	},
	{
		sourceTag: 'scope:storybook',
		onlyDependOnLibsWithTags: [
			'scope:storybook',
			'scope:shared'
		]
	}
];
const typeConstraints = [{
	sourceTag: 'type:app',
	onlyDependOnLibsWithTags: [
		'type:data-access',
		'type:domain',
		'type:feature',
		'type:integration',
		'type:protocol',
		'type:shared',
		'type:ui',
		'type:util'
	]
},
	{
		sourceTag: 'type:ui-app',
		onlyDependOnLibsWithTags: [
			'type:data-access',
			'type:domain',
			'type:feature',
			'type:integration',
			'type:protocol',
			'type:shared',
			'type:ui',
			'type:util'
		]
	},
	{
		sourceTag: 'type:feature',
		onlyDependOnLibsWithTags: [
			'type:data-access',
			'type:domain',
			'type:feature',
			'type:protocol',
			'type:shared',
			'type:ui',
			'type:util'
		]
	},
	{
		sourceTag: 'type:ui',
		onlyDependOnLibsWithTags: ['type:ui', 'type:domain', 'type:protocol', 'type:shared', 'type:util']
	},
	{
		sourceTag: 'type:data-access',
		onlyDependOnLibsWithTags: ['type:data-access', 'type:domain', 'type:protocol', 'type:shared', 'type:util']
	},

	// server side
	{
		sourceTag: 'type:server-app',
		onlyDependOnLibsWithTags: [
			'type:server-app',
			'type:server-utils',
			'type:integration',
			'type:data-access',
			'type:domain',
			'type:protocol',
			'type:shared',
			'type:util'
		]
	},
	{
		sourceTag: 'type:server-utils',
		onlyDependOnLibsWithTags: [
			'type:server-utils',
			'type:integration',
			'type:domain',
			'type:protocol',
			'type:shared',
			'type:util'
		]
	},
	{
		sourceTag: 'type:integration',
		onlyDependOnLibsWithTags: ['type:integration', 'type:domain', 'type:protocol', 'type:shared', 'type:util']
	},

	// keep core clean
	{
		sourceTag: 'type:domain',
		onlyDependOnLibsWithTags: ['type:domain', 'type:shared', 'type:util']
	},
	{
		sourceTag: 'type:protocol',
		onlyDependOnLibsWithTags: ['type:protocol', 'type:shared', 'type:util']
	},
	{
		sourceTag: 'type:shared',
		onlyDependOnLibsWithTags: ['type:shared', 'type:util']
	},
	{
		sourceTag: 'type:util',
		onlyDependOnLibsWithTags: ['type:util']
	},

	// tests
	{
		sourceTag: 'type:testing',
		onlyDependOnLibsWithTags: ['type:testing', 'type:util', 'type:shared', 'type:domain', 'type:protocol']
	},
	{
		sourceTag: 'type:e2e',
		onlyDependOnLibsWithTags: [
			'type:e2e',
			'type:ui-app',
			'type:server-app',
			'type:ui',
			'type:protocol',
			'type:shared',
			'type:util'
		]
	},
	{
		sourceTag: 'type:tool',
		onlyDependOnLibsWithTags: ['type:tool', 'type:util', 'type:data-access', 'type:domain']
	}];
const testTypeConstraints = [
	...typeConstraints.map((constraint) => {
		return {
			sourceTag: constraint.sourceTag,
			onlyDependOnLibsWithTags: [...constraint.onlyDependOnLibsWithTags, 'type:testing']
		};
	})
];

export default [
	...nx.configs['flat/base'],
	...nx.configs['flat/typescript'],
	...nx.configs['flat/javascript'],
	{
		rules: {
			// Preserve the ESLint 9 recommended rule set during the v10 upgrade.
			'preserve-caught-error': 'off'
		}
	},

	{
		ignores: [
			'**/.angular',
			'**/.nx',
			'**/coverage',
			'**/dist',
			'**/out-tsc',
			'**/release',
			'apps/**/tools/**',
			'**/vitest.config.*.timestamp*',
			'*.log',
			'**/.tmp/**',
			'**/node_modules/**',
			'vitest.config.*',
			'vitest.setup.*',
			'vite*.workspace.*',
			'global.d.ts',
			'**/global.d.ts',
			'**/src-tauri/target/**',
			'**/storybook-static/**'
		]
	},

	// -----------------------------
	// Nx module boundaries
	// -----------------------------
	{
		files: ['**/*.{ts,tsx,js,jsx}'],
		rules: {
			'@nx/enforce-module-boundaries': [
				'error',
				{
					// Libraries do not necessarily have to be buildable -> less hassle during the merge
					enforceBuildableLibDependency: false,

					// ESLint configuration files may be imported
					allow: [String.raw`^\.\./nx-plugins/storybook/src/product-files$`, String.raw`^.*/eslint\\.config\\.[cm]?[jt]s$`],

					depConstraints: [
						// -------------------------
						// Platform barriers
						// -------------------------
						...platformConstraints,

						// -------------------------
						// Scope barriers (pro Thema)
						// -------------------------
						...scopeConstraints,

						// -------------------------
						// Type / Layering
						// -------------------------
						...typeConstraints
					]
				}
			]
		}
	},

	// Disable JSDoc rules for HTML/template files (Angular templates can confuse jsdoc parser)
	{
		files: ['**/*.html', '**/*.template.html', '**/*component.html'],
		rules: {
			'jsdoc/require-jsdoc': 'off',
			'jsdoc/require-description-complete-sentence': 'off'
		}
	},

	// Disable jsdoc for common config files (playwright/vite/other configs)
	{
		files: ['**/playwright.config.*', '**/vitest.config.*', '**/vite*.workspace.*'],
		rules: {
			'jsdoc/require-jsdoc': 'off',
			'jsdoc/require-description-complete-sentence': 'off'
		}
	},

	// -----------------------------
	// Shared TS rules (non-type-aware, fast)
	{
		files: ['**/*.ts'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
				allowDefaultProject: ['./global.d.ts'],
				createDefaultProgram: true
			}
		},
		plugins: {
			'import-x': importX,
			'unused-imports': unusedImports,
			jsdoc,
			'@typescript-eslint': tseslint.plugin
		},
		rules: {
			// imports
			'unused-imports/no-unused-imports': 'error',
			'@typescript-eslint/no-unused-vars': 'off',

			'@typescript-eslint/no-explicit-any': 'error',
			'@typescript-eslint/no-non-null-assertion': 'warn',

			// keep it readable and avoid Nx pain
			'import-x/no-cycle': ['error'],
			'import-x/order': [
				'warn',
				{
					'newlines-between': 'always',
					alphabetize: { order: 'asc', caseInsensitive: true }
				}
			],

			// docs only for public/exported APIs (not every private helper)
			'jsdoc/require-jsdoc': [
				'error',
				{
					// Use explicit selectors in `contexts` instead of the broad `require` map
					require: {},
					contexts: [
						'ExportNamedDeclaration > FunctionDeclaration',
						'ExportNamedDeclaration > ClassDeclaration',
						'ExportDefaultDeclaration > FunctionDeclaration',
						'ExportDefaultDeclaration > ClassDeclaration',
						"MethodDefinition[accessibility='public']"
					]
				}
			],
			'jsdoc/no-blank-blocks': 'error',
			'jsdoc/require-description': 'error',
			// Turned off because it crashes on non-JS file types (HTML/config) in current plugin version
			'jsdoc/require-description-complete-sentence': 'off',

			eqeqeq: 'error',
			'no-debugger': 'error',
			'no-console': 'error',
			'@/no-extra-semi': 'error',

			'@typescript-eslint/explicit-function-return-type': 'error',
			'@typescript-eslint/explicit-member-accessibility': [
				'error',
				{
					ignoredMethodNames: [
						'ngOnInit',
						'ngOnChanges',
						'ngAfterViewInit',
						'ngAfterViewChecked',
						'ngOnDestroy',
						'ngAfterContentInit',
						'onResize',
						'ngDoCheck'
					],
					overrides: {
						properties: 'explicit',
						constructors: 'no-public'
					}
				}
			],
			'@typescript-eslint/no-require-imports': 'error'
		}
	},

	// -----------------------------
	// Type-aware rules
	//
	...defineConfig({
		files: ['**/app/**/*.ts', '**/lib/**/*.ts'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
				allowDefaultProject: ['./global.d.ts'],
				createDefaultProgram: true
			}
		},
		rules: {
			'@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
			'import-x/no-duplicates': ['error', { 'prefer-inline': true }],
			'@typescript-eslint/no-floating-promises': 'error',
			'@typescript-eslint/no-misused-promises': 'error',
			'@typescript-eslint/await-thenable': 'error',
			'@typescript-eslint/switch-exhaustiveness-check': 'error',
			'@typescript-eslint/no-unnecessary-condition': 'error'
		}
	}),

	// -----------------------------
	// Class-based architecture
	{
		files: ['**/src/**/*.ts'],
		ignores: [
			// Type declarations
			'**/*.d.ts',

			// Tests
			'**/*.spec.ts',
			'**/*.test.ts',
			'**/test-setup.ts',
			'**/testing/**',
			'**/mocks/**',
			'**/test-utils/**',

			// Test infrastructure
			'**/e2e-helpers.ts',
			'**/vi-mocks.ts',
			'**/test-utils.ts',

			// Storybook helpers
			'**/story-text.ts',

			// Storybook
			'**/*.stories.ts',
			'**/.storybook/**',

			// Angular functional APIs
			'**/*.guard.ts',
			'**/*.interceptor.ts',
			'**/*.resolver.ts',
			'**/*.validator.ts',
			'**/*.provider.ts',
			'**/*.providers.ts',
			'**/*.factory.ts',

			// Application bootstrap and configuration
			'**/main.ts',
			'**/*.config.ts',
			'**/*.routes.ts'
		],
		rules: {
			'@typescript-eslint/no-extraneous-class': [
				'error',
				{
					allowStaticOnly: true,
					allowWithDecorator: true
				}
			],

			'no-restricted-syntax': [
				'error',
				{
					selector: ':matches(Program, ExportNamedDeclaration, ExportDefaultDeclaration) > FunctionDeclaration',
					message: 'Standalone functions are not allowed. Use an instance or static class method instead.'
				},
				{
					selector:
						':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > :matches(ArrowFunctionExpression, FunctionExpression)',
					message: 'Standalone function expressions are not allowed. Use an instance or static class method instead.'
				},
				{
					selector: 'ExportDefaultDeclaration > :matches(ArrowFunctionExpression, FunctionExpression)',
					message: 'Standalone default-exported functions are not allowed. Use an instance or static class method instead.'
				},
				{
					selector:
						':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > :matches(TSAsExpression, TSSatisfiesExpression, TSTypeAssertion) > :matches(ArrowFunctionExpression, FunctionExpression)',
					message: 'Standalone functions with type assertions are not allowed. Use an instance or static class method instead.'
				},
				{
					selector:
						'ExportDefaultDeclaration > :matches(TSAsExpression, TSSatisfiesExpression, TSTypeAssertion) > :matches(ArrowFunctionExpression, FunctionExpression)',
					message:
						'Standalone default-exported functions with type assertions are not allowed. Use an instance or static class method instead.'
				}
			]
		}
	},

	// tests: less rigorous
	{
		files: ['**/*.spec.ts', '**/*.test.ts', '**/*.e2e.ts', '**/*.e2e-spec.ts', '**/test-setup.ts', '**/e2e-helpers.ts'],
		rules: {
			'@typescript-eslint/no-explicit-any': 'off',
			'jsdoc/require-jsdoc': 'off',
			'no-console': 'off',
			'@typescript-eslint/no-unnecessary-condition': 'off',
			'@typescript-eslint/explicit-function-return-type': 'off',
			'@nx/enforce-module-boundaries': [
				'error',
				{
					depConstraints: [
						// -------------------------
						// Platform barriers
						// -------------------------
						...platformConstraints,

						// -------------------------
						// Scope barriers (pro Thema)
						// -------------------------
						...scopeConstraints,

						// -------------------------
						// Type / Layering
						// -------------------------
						...testTypeConstraints
					]
				}
			]
		}
	},

	{
		files: ['**/*.{js,jsx}'],
		rules: {
			'no-console': 'off',
			'@typescript-eslint/explicit-function-return-type': 'off',
			'@typescript-eslint/no-require-imports': 'off'
		}
	},

	// Prettier last
	prettier
];
// CLI entry points use stdout and private helpers without public API documentation.
export const cliConfig = {
	files: ['**/*.ts'],
	rules: { 'no-console': 'off', 'jsdoc/require-jsdoc': 'off', '@typescript-eslint/explicit-function-return-type': 'off' }
};
