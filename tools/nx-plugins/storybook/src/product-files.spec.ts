/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import { ProductFiles } from './product-files.ts';

describe('ProductFiles', () => {
	const project = {
		root: 'libs/example',
		projectType: 'library' as const,
		metadata: {
			assets: [
				{ input: '{projectRoot}/manual', glob: '**/*.mdx', output: 'guide' },
				{ input: '{projectRoot}/storybook', glob: '**/*', output: 'storybook', consumers: ['storybook'] }
			]
		},
		targets: {
			build: {
				options: {
					assets: ['libs/example/public', { input: 'libs/example/images/', glob: '*.svg', output: 'images' }]
				}
			}
		}
	};

	it('filters declarations by application consumer and normalizes native assets', () => {
		expect(ProductFiles.declarations(project)).toEqual([project.metadata.assets[0]]);
		expect(ProductFiles.declarations({ root: 'libs/empty', projectType: 'library' })).toEqual([]);
		expect(ProductFiles.assets(project).map(({ input }) => input)).toEqual([
			'libs/example/manual',
			'libs/example/public',
			'libs/example/images'
		]);
	});

	it('matches paths and respects glob ignores', () => {
		const assets = ProductFiles.assets(project);
		expect(ProductFiles.matches('libs/example/manual', assets)).toBe(true);
		expect(ProductFiles.matches('libs/example/manual/chapter.mdx', assets)).toBe(true);
		expect(ProductFiles.matches('libs/example/manual/chapter.txt', assets)).toBe(false);
		expect(
			ProductFiles.matches('libs/example/manual/chapter.mdx', [{ input: 'libs/example/manual', glob: '**/*', ignore: ['**/*.mdx'] }])
		).toBe(false);
		expect(ProductFiles.matches('libs/other/manual/chapter.mdx', assets)).toBe(false);
	});

	it('prioritizes published documentation over Storybook classification', () => {
		const assets = ProductFiles.assets(project);
		expect(ProductFiles.isPublishedMdx('apps/example/public/guide.mdx')).toBe(true);
		expect(ProductFiles.isPublishedMdx('libs/example/manual/guide.mdx', assets)).toBe(true);
		expect(ProductFiles.isPublishedMdx('libs/example/docs/guide.mdx', assets)).toBe(false);
		expect(ProductFiles.isStorybook('libs/example/button.stories.ts')).toBe(true);
		expect(ProductFiles.isStorybook('libs/example/docs/guide.mdx')).toBe(true);
		expect(ProductFiles.isStorybook('libs/example/manual/guide.mdx', assets)).toBe(false);
	});
});
