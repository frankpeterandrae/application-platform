/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { ExecutorContext, ProjectConfiguration, TargetConfiguration } from '@nx/devkit';

import { AngularAssets } from './angular-assets.ts';
import type { AngularAsset } from './models.ts';

/**
 * Creates an isolated executor context with dynamically resolved Angular assets.
 */
export class AngularAssetContext {
	/**
	 * Creates a context for the original Angular application or dev-server builder.
	 *
	 * @param context Original Nx executor context.
	 * @returns Executor context with resolved asset configuration.
	 */
	public static create(context: ExecutorContext): ExecutorContext {
		const { projectName, targetName, projectGraph, projectsConfigurations } = context;

		if (!projectName || (targetName !== 'build' && targetName !== 'serve')) {
			throw new Error('Expected a project with a build or serve target.');
		}

		const assets = AngularAssets.resolve(context.root, projectGraph, projectName);

		const node = projectGraph.nodes[projectName];
		const project = projectsConfigurations.projects[projectName];

		const data = this.configure(node.data, assets, targetName);
		const configured = this.configure(project, assets, targetName);

		return {
			...context,
			target: configured.targets?.[targetName],
			projectsConfigurations: {
				...projectsConfigurations,
				projects: {
					...projectsConfigurations.projects,
					[projectName]: configured
				}
			},
			projectGraph: {
				...projectGraph,
				nodes: {
					...projectGraph.nodes,
					[projectName]: {
						...node,
						data
					}
				}
			}
		};
	}

	private static configure(project: ProjectConfiguration, assets: AngularAsset[], targetName: 'build' | 'serve'): ProjectConfiguration {
		const build = project?.targets?.['build'];

		if (!build) {
			throw new Error('Missing Angular build target.');
		}

		const targets: Record<string, TargetConfiguration> = {
			...project.targets,
			build: {
				...build,
				executor: '@angular/build:application',
				options: {
					...build.options,
					assets
				}
			}
		};

		if (targetName === 'serve') {
			const serve = project.targets?.['serve'];

			if (!serve) {
				throw new Error('Missing Angular serve target.');
			}

			targets['serve'] = {
				...serve,
				executor: '@angular/build:dev-server'
			};
		}

		return {
			...project,
			targets
		};
	}
}
