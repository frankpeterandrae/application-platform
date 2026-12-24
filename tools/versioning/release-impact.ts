import type { ProjectGraph } from '@nx/devkit';
import { fileDataDepTarget, type FileMapCache } from '@nx/devkit/internal';

import { ProductFiles } from '../nx-plugins/storybook/src/product-files';

import { git } from './git-version';
import { chooseBump, classify, closure, isProductPath, withoutCopyright, type Bump } from './version-rules';

const nonProductTargets = /^(?:test|lint|e2e|typecheck|stylelint|serve|preview|watch)(?:$|-)/i;

function productConfig(ref: string, path: string) {
	const data = JSON.parse(git('show', ref + ':' + path).replace(/^\uFEFF/, ''));
	return {
		assets: ProductFiles.declarations(data).map(({ consumers: _consumers, ...declaration }) => declaration),
		implicitDependencies: data.implicitDependencies ?? [],
		targets: Object.fromEntries(Object.entries(data.targets ?? {}).filter(([name]) => !nonProductTargets.test(name)))
	};
}

export function changedProductPaths(base: string, head: string, graph?: ProjectGraph): string[] {
	const assets = Object.values(graph?.nodes ?? {}).flatMap((node) => ProductFiles.assets(node.data));
	const changed = git('diff', '--name-status', '-z', '--no-renames', base, head).split('\0');
	const paths: string[] = [];
	for (let i = 0; i + 1 < changed.length; i += 2) {
		const [status, path] = [changed[i], changed[i + 1]];
		if (!isProductPath(path, assets)) continue;
		if (
			status === 'M' &&
			path.endsWith('/project.json') &&
			JSON.stringify(productConfig(base, path)) === JSON.stringify(productConfig(head, path))
		)
			continue;
		if (
			status === 'M' &&
			/\.(?:[cm]?[jt]sx?|php|scss|css|html|svg)$/i.test(path) &&
			withoutCopyright(git('show', base + ':' + path)) === withoutCopyright(git('show', head + ':' + path))
		)
			continue;
		paths.push(path);
	}
	if (paths.includes('package.json')) {
		for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
			const before = JSON.parse(git('show', base + ':package.json'))[field] ?? {};
			const after = JSON.parse(git('show', head + ':package.json'))[field] ?? {};
			for (const pkg of new Set([...Object.keys(before), ...Object.keys(after)])) {
				if (before[pkg] !== after[pkg]) paths.push('npm:' + pkg);
			}
		}
	}
	return paths;
}

type ProjectFiles = FileMapCache['fileMap']['projectFileMap'];

export function graphDependencies(graph: ProjectGraph, files: ProjectFiles, app: string): Set<string> {
	const productionGraph = new Map<string, Set<string>>();
	for (const [name, node] of Object.entries(graph.nodes)) {
		const targets = new Set(
			(files[name] ?? []).filter(({ file }) => isProductPath(file)).flatMap(({ deps }) => (deps ?? []).map(fileDataDepTarget))
		);
		for (const { target, type } of graph.dependencies[name] ?? []) {
			if (type === 'implicit') targets.add(target);
		}
		// Nx source edges do not cover every asset copied by an executor.
		for (const { input } of ProductFiles.assets(node.data)) {
			const owner = ownerOf(graph, input);
			if (owner) targets.add(owner.name);
		}
		productionGraph.set(
			name,
			new Set([...targets].filter((target) => !graph.nodes[target] || isProductPath(graph.nodes[target].data.root)))
		);
	}
	return closure([app], productionGraph);
}

function ownerOf(graph: ProjectGraph, path: string) {
	return Object.values(graph.nodes)
		.filter(({ data }) => path === data.root || path.startsWith(data.root + '/'))
		.sort((a, b) => b.data.root.length - a.data.root.length)[0];
}
export function projectTouched(graph: ProjectGraph, dependencies: ReadonlySet<string>, path: string): boolean {
	if (path.startsWith('npm:')) return dependencies.has(path);
	const owner = ownerOf(graph, path);
	if (owner && dependencies.has(owner.name)) return true;
	for (const project of dependencies) {
		const node = graph.nodes[project];
		if (node && ProductFiles.matches(path, ProductFiles.assets(node.data))) return true;
	}
	if (!/^(?:scripts|tools)\//.test(path)) return false;
	for (const project of dependencies) {
		for (const target of ['build', 'build-production', 'package-plugin']) {
			const options = graph.nodes[project]?.data.targets?.[target]?.options;
			const commands = [options?.['command'], ...(options?.['commands'] ?? [])];
			if (
				commands.some((entry) => {
					const command = typeof entry === 'string' ? entry : entry?.command;
					return command?.split(/\s+/).some((arg: string) => arg.replace(/^\.\//, '') === path);
				})
			)
				return true;
		}
	}
	return false;
}

export function changeBump(message: string, graph: ProjectGraph, dependencies: ReadonlySet<string>): Bump {
	return chooseBump(classify(message), dependencies, new Set(Object.keys(graph.nodes))).bump;
}
