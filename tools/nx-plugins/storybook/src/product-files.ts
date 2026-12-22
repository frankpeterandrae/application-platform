/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { posix } from 'node:path';

import type { ProjectConfiguration } from '@nx/devkit';

interface Asset {
	input: string;
	output?: string;
	glob: string;
	ignore?: string[];
	consumers?: string[];
}

/** Shared, filesystem-independent classification for current and deleted paths. */
export class ProductFiles {
	/** Keep only asset declarations that can affect application output. */
	public static declarations(project: ProjectConfiguration): Asset[] {
		const assets = project.metadata?.['assets'];
		return Array.isArray(assets) ? assets.filter((asset) => !asset.consumers || asset.consumers.includes('application')) : [];
	}

	/** Also cover native Nx builders, including their string shorthand. */
	public static assets(project: ProjectConfiguration): Asset[] {
		const native = project.targets?.['build']?.options?.['assets'] ?? [];
		return [...this.declarations(project), ...native].map((item: Asset | string) => {
			const asset = typeof item === 'string' ? { input: item, glob: '**/*' } : item;
			const input = posix.normalize(asset.input.replaceAll('\\', '/').replaceAll('{projectRoot}', project.root)).replace(/\/$/, '');
			return { ...asset, input };
		});
	}

	/** Match declarations without requiring the source to still exist. */
	public static matches(path: string, assets: readonly Asset[]): boolean {
		return assets.some(({ input, glob, ignore }) => {
			if (path === input) return true;
			const relative = posix.relative(input, path);
			return (
				!relative.startsWith('../') &&
				relative !== '..' &&
				posix.matchesGlob(relative, glob) &&
				!ignore?.some((pattern) => posix.matchesGlob(relative, pattern))
			);
		});
	}

	/** Published MDX takes precedence over documentation exclusions. */
	public static isPublishedMdx(path: string, assets: readonly Asset[] = []): boolean {
		return /\.mdx$/i.test(path) && (/(^|\/)(public|src\/assets)\//i.test(path) || this.matches(path, assets));
	}

	/** Story files and documentation do not contribute to a local build identity. */
	public static isStorybook(path: string, assets: readonly Asset[] = []): boolean {
		return path.endsWith('.stories.ts') || (path.endsWith('.mdx') && !this.isPublishedMdx(path, assets));
	}
}
