/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { globSync, statSync } from 'node:fs';
import { isAbsolute, posix, relative, resolve } from 'node:path';

import { AssetConsumer, type AssetProject, type ProjectAsset, type ProjectAssetFile, type ResolvedProjectAsset } from './models.ts';

/**
 * Discovers and validates asset declarations of Nx projects.
 */
export class AssetDiscovery {
	private static readonly ASSET_CONSUMERS = new Set<unknown>(Object.values(AssetConsumer));

	/**
	 * Reads and validates asset declarations from project metadata.
	 *
	 * @param project Nx project configuration.
	 * @param consumer Requested asset consumer.
	 * @returns Asset declarations available to the consumer.
	 */
	public static readProjectAssets(project: AssetProject, consumer: AssetConsumer): ProjectAsset[] {
		const { name, configuration } = project;

		const declarations: unknown = configuration.metadata?.['assets'] ?? [];

		if (!Array.isArray(declarations)) {
			throw new Error(`Invalid asset configuration in project "${name}".`);
		}

		const assets: ProjectAsset[] = [];

		for (const declaration of declarations) {
			const asset = typeof declaration === 'object' && declaration !== null ? { output: '', ...declaration } : declaration;

			if (!this.isAsset(asset)) {
				throw new Error(`Invalid asset declaration in project "${name}": ` + JSON.stringify(declaration));
			}

			if (asset.consumers === undefined || asset.consumers.includes(consumer)) {
				assets.push(asset);
			}
		}

		return assets;
	}

	private static isAsset(value: unknown): value is ProjectAsset {
		if (typeof value !== 'object' || value === null || Array.isArray(value)) {
			return false;
		}

		return (
			'glob' in value &&
			typeof value.glob === 'string' &&
			'input' in value &&
			typeof value.input === 'string' &&
			'output' in value &&
			typeof value.output === 'string' &&
			(!('ignore' in value) || (Array.isArray(value.ignore) && value.ignore.every((entry: unknown) => typeof entry === 'string'))) &&
			(!('consumers' in value) || this.isAssetConsumerList(value.consumers))
		);
	}

	private static isAssetConsumerList(value: unknown): value is AssetConsumer[] {
		return Array.isArray(value) && value.length > 0 && value.every((consumer: unknown) => this.ASSET_CONSUMERS.has(consumer));
	}

	/**
	 * Resolves asset declarations against the workspace root.
	 *
	 * @param workspaceRoot Absolute workspace root.
	 * @param project Nx project configuration.
	 * @param consumer Requested asset consumer.
	 * @returns Resolved asset declarations.
	 */
	public static resolveProjectAssets(workspaceRoot: string, project: AssetProject, consumer: AssetConsumer): ResolvedProjectAsset[] {
		return this.readProjectAssets(project, consumer).map((asset) => ({
			...asset,
			projectName: project.name,
			input: this.resolveInput(workspaceRoot, project, asset.input),
			output: this.resolveOutput(project, asset.output)
		}));
	}

	private static resolveInput(workspaceRoot: string, project: AssetProject, input: string): string {
		const resolvedInput = resolve(workspaceRoot, this.normalizePath(input.replaceAll('{projectRoot}', project.configuration.root)));

		const relativeInput = relative(workspaceRoot, resolvedInput);

		if (relativeInput === '..' || this.normalizePath(relativeInput).startsWith('../') || isAbsolute(relativeInput)) {
			throw new Error(`Asset input outside workspace in project "${project.name}": ${resolvedInput}`);
		}

		return resolvedInput;
	}

	private static resolveOutput(project: AssetProject, output: string): string {
		const normalizedOutput = this.normalizePath(output).replace(/^\/+/, '');

		if (normalizedOutput.split('/').includes('..') || /^[a-zA-Z]:/.test(normalizedOutput)) {
			throw new Error(`Invalid asset output in project "${project.name}": ${output}`);
		}

		return posix.normalize(normalizedOutput || '.');
	}

	private static normalizePath(path: string): string {
		return path.replaceAll('\\', '/');
	}

	/**
	 * Discovers files matching a resolved asset declaration.
	 *
	 * @param asset Resolved asset declaration.
	 * @returns Matching asset files.
	 */
	public static discoverAssetFiles(asset: ResolvedProjectAsset): ProjectAssetFile[] {
		const { input, output, projectName, glob, ignore } = asset;

		if (!statSync(input, { throwIfNoEntry: false })?.isDirectory()) {
			throw new Error(`Asset directory not found in project "${projectName}": ${input}`);
		}

		const files: ProjectAssetFile[] = [];

		for (const file of globSync(glob, { cwd: input, exclude: ignore ?? [] })) {
			const source = resolve(input, file);
			const path = this.normalizePath(relative(input, source));

			if (path === '..' || path.startsWith('../') || isAbsolute(path)) {
				throw new Error(`Asset outside input directory in project "${projectName}": ${file}`);
			}

			if (statSync(source).isFile()) {
				files.push({
					projectName,
					source,
					destination: posix.join(output, path)
				});
			}
		}

		return files;
	}

	/**
	 * Discovers assets across multiple projects and validates
	 * unique destination paths.
	 *
	 * @param workspaceRoot Absolute workspace root.
	 * @param projects Relevant Nx projects.
	 * @param consumer Requested asset consumer.
	 * @returns Unique asset files sorted by destination.
	 */
	public static discoverAssets(workspaceRoot: string, projects: readonly AssetProject[], consumer: AssetConsumer): ProjectAssetFile[] {
		const files = new Map<string, ProjectAssetFile>();

		for (const project of projects) {
			for (const asset of this.resolveProjectAssets(workspaceRoot, project, consumer)) {
				for (const file of this.discoverAssetFiles(asset)) {
					this.addAssetFile(files, file);
				}
			}
		}

		return [...files.values()].sort((a, b) => {
			if (a.destination === b.destination) {
				return 0;
			}

			return a.destination < b.destination ? -1 : 1;
		});
	}

	private static addAssetFile(files: Map<string, ProjectAssetFile>, file: ProjectAssetFile): void {
		const existing = files.get(file.destination);

		if (!existing) {
			files.set(file.destination, file);
			return;
		}

		if (existing.source !== file.source) {
			throw new Error(
				`Asset collision: ${file.destination}\n` +
					`- ${existing.projectName}: ${existing.source}\n` +
					`- ${file.projectName}: ${file.source}`
			);
		}
	}
}
