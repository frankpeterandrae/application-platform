/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { existsSync, globSync, statSync } from 'node:fs';
import { isAbsolute, posix, relative, resolve } from 'node:path';

import type { ResolvedStorybookAsset, StorybookAsset, StorybookAssetFile, StorybookProject } from '../models.ts';

/**
 * Validates an asset declaration.
 *
 * @param value Asset configuration.
 * @returns Whether the declaration is valid.
 */
function isAsset(value: unknown): value is StorybookAsset {
	if (typeof value !== 'object' || value === null) {
		return false;
	}

	return (
		'glob' in value &&
		typeof value.glob === 'string' &&
		'input' in value &&
		typeof value.input === 'string' &&
		'output' in value &&
		typeof value.output === 'string' &&
		(!('ignore' in value) || (Array.isArray(value.ignore) && value.ignore.every((entry: unknown) => typeof entry === 'string')))
	);
}

/**
 * Reads asset declarations from a project configuration.
 *
 * @param project Storybook project.
 * @returns Declared project assets.
 */
export function readProjectAssets(project: StorybookProject): StorybookAsset[] {
	const { name, configuration } = project;

	const metadataAssets: unknown = configuration.metadata?.['assets'] ?? [];

	const buildAssets: unknown =
		configuration.projectType === 'application' ? (configuration.targets?.['build']?.options?.['assets'] ?? []) : [];

	const assets: StorybookAsset[] = [];

	for (const declarations of [metadataAssets, buildAssets]) {
		if (!Array.isArray(declarations)) {
			throw new Error(`Invalid asset configuration in project "${name}".`);
		}

		for (const declaration of declarations) {
			const asset = typeof declaration === 'object' && declaration !== null ? { output: '', ...declaration } : declaration;

			if (!isAsset(asset)) {
				throw new Error(`Invalid asset declaration in project "${name}": ` + JSON.stringify(declaration));
			}

			assets.push(asset);
		}
	}

	return assets;
}

/**
 * Converts filesystem separators into URL-compatible separators.
 *
 * @param path Filesystem path.
 * @returns Normalized path.
 */
function normalizePath(path: string): string {
	return path.replaceAll('\\', '/');
}

/**
 * Resolves asset declarations against the workspace root.
 *
 * @param workspaceRoot Absolute workspace root.
 * @param project Storybook project.
 * @returns Resolved asset declarations.
 */
export function resolveProjectAssets(workspaceRoot: string, project: StorybookProject): ResolvedStorybookAsset[] {
	return readProjectAssets(project).map((asset) => {
		const input = resolve(workspaceRoot, asset.input.replaceAll('{projectRoot}', project.configuration.root));

		const relativeInput = relative(workspaceRoot, input);

		if (relativeInput === '..' || normalizePath(relativeInput).startsWith('../') || isAbsolute(relativeInput)) {
			throw new Error(`Asset input outside workspace in project "${project.name}": ${input}`);
		}

		const output = normalizePath(asset.output).replace(/^\/+/, '');

		if (output.split('/').includes('..') || /^[a-zA-Z]:/.test(output)) {
			throw new Error(`Invalid asset output in project "${project.name}": ${asset.output}`);
		}

		return {
			...asset,
			projectName: project.name,
			input,
			output: posix.normalize(output || '.')
		};
	});
}

/**
 * Expands an asset declaration into individual files.
 *
 * @param asset Resolved asset declaration.
 * @returns Matching asset files.
 */
export function discoverAssetFiles(asset: ResolvedStorybookAsset): StorybookAssetFile[] {
	if (!existsSync(asset.input)) {
		throw new Error(`Asset directory not found in project ` + `"${asset.projectName}": ${asset.input}`);
	}

	return globSync(asset.glob, {
		cwd: asset.input,
		exclude: asset.ignore ?? []
	})
		.filter((file) => statSync(resolve(asset.input, file)).isFile())
		.map((file) => ({
			projectName: asset.projectName,
			source: resolve(asset.input, file),
			destination: posix.join(asset.output, normalizePath(file))
		}));
}

/**
 * Discovers assets and validates unique destination paths.
 *
 * @param workspaceRoot Absolute workspace root.
 * @param projects Relevant Storybook projects.
 * @returns Unique asset files.
 */
export function discoverStorybookAssets(workspaceRoot: string, projects: readonly StorybookProject[]): StorybookAssetFile[] {
	const files = new Map<string, StorybookAssetFile>();

	for (const project of projects) {
		const assets = resolveProjectAssets(workspaceRoot, project);

		for (const asset of assets) {
			for (const file of discoverAssetFiles(asset)) {
				const existing = files.get(file.destination);

				if (existing) {
					if (existing.source !== file.source) {
						throw new Error(
							`Storybook asset collision: ${file.destination}\n` +
								`- ${existing.projectName}: ${existing.source}\n` +
								`- ${file.projectName}: ${file.source}`
						);
					}

					continue;
				}

				files.set(file.destination, file);
			}
		}
	}

	return [...files.values()].sort((a, b) => a.destination.localeCompare(b.destination));
}
