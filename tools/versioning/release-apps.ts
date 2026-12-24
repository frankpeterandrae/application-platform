/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ProjectGraph } from '@nx/devkit';
import { createProjectGraphAsync } from '@nx/devkit';
import { readFileMapCache } from '@nx/devkit/internal';

import { gitExecutable } from './git-executable';
import { appTags, git, nextVersion, workingTreeChanges } from './git-version';
import { changeBump, changedProductPaths, graphDependencies, projectTouched } from './release-impact';
import { highest, type Bump } from './version-rules';

type PlannedRelease = { app: string; tag: string; bump: Bump };
type ChangePaths = (base: string, end: string) => string[];
type ProjectFiles = NonNullable<ReturnType<typeof readFileMapCache>>['fileMap']['projectFileMap'];

const apply = process.argv.includes('--apply');
if (process.argv.slice(2).some((arg) => arg !== '--apply' && arg !== '--dry-run')) {
	throw new Error('Usage: tsx tools/versioning/release-apps.ts [--dry-run | --apply]');
}

export function isAncestor(before: string, after: string): boolean {
	const result = spawnSync(gitExecutable, ['merge-base', '--is-ancestor', before, after], { encoding: 'utf8' });
	if (result.error) throw result.error;
	if (result.status !== 0 && result.status !== 1) throw new Error(result.stderr || 'Git ancestry check failed');
	return result.status === 0;
}

function validateCheckout(head: string, applyRelease: boolean): void {
	if (git('rev-parse', '--is-shallow-repository') === 'true') throw new Error('Full Git history is required');
	if (applyRelease) {
		if (workingTreeChanges().length) throw new Error('Tagging requires a clean checkout');
		git('fetch', '--tags', 'origin', 'refs/heads/main:refs/remotes/origin/main');
		if (!isAncestor(head, 'refs/remotes/origin/main')) throw new Error('Expected a commit on main');
	}
}

function releaseApplications(graph: ProjectGraph): string[] {
	const apps = Object.values(graph.nodes)
		.filter((node) => node.type === 'app' && node.data.tags?.includes('release:app'))
		.map((node) => node.name)
		.sort((a, b) => a.localeCompare(b));
	if (!apps.length) throw new Error('No release applications in the Nx graph');
	return apps;
}

function cachedChanges(graph: ProjectGraph): ChangePaths {
	const changes = new Map<string, string[]>();
	return (base, end) => {
		const key = base + '..' + end;
		if (!changes.has(key)) changes.set(key, changedProductPaths(base, end, graph));
		return changes.get(key)!;
	};
}

export function supersedingTag(tags: string[], latest: string | undefined, head: string): string | undefined {
	const candidates = latest ? tags.slice(0, tags.indexOf(latest)) : tags;
	return candidates.find((tag) => isAncestor(head, tag + '^{commit}'));
}

function sideCommitBumps(
	merged: string[],
	parent: string,
	integration: Set<string>,
	graph: ProjectGraph,
	dependencies: Set<string>,
	changesBetween: ChangePaths
): Bump[] {
	const side = git('rev-list', '--no-merges', ...merged, '^' + parent);
	return side
		.split('\n')
		.filter(Boolean)
		.flatMap((commit) =>
			changesBetween(commit + '^', commit).some((path) => integration.has(path))
				? [changeBump(git('show', '-s', '--format=%B', commit), graph, dependencies)]
				: []
		);
}

function commitBump(
	sha: string,
	netPaths: Set<string>,
	graph: ProjectGraph,
	dependencies: Set<string>,
	changesBetween: ChangePaths
): Bump | undefined {
	const [parent, ...merged] = git('show', '-s', '--format=%P', sha).split(' ');
	const integration = new Set(changesBetween(parent, sha).filter((path) => netPaths.has(path)));
	if (!integration.size) return;
	const message = git('show', '-s', '--format=%B', sha);
	if (merged.length === 0 || /^(?:[a-z]+)(?:\([^)]+\))?!?:\s/im.test(message)) {
		return changeBump(message, graph, dependencies);
	}
	const partBumps = sideCommitBumps(merged, parent, integration, graph, dependencies, changesBetween);
	return partBumps.length ? highest(partBumps) : 'patch';
}

function applicationBump(
	app: string,
	base: string,
	head: string,
	graph: ProjectGraph,
	files: ProjectFiles,
	changesBetween: ChangePaths
): Bump {
	const dependencies = graphDependencies(graph, files, app);
	const netPaths = new Set(changesBetween(base, head).filter((path) => projectTouched(graph, dependencies, path)));
	if (!netPaths.size) return 'none';
	const commits = git('rev-list', '--first-parent', base + '..' + head).split('\n');
	return highest(
		commits.flatMap((sha) => {
			const bump = commitBump(sha, netPaths, graph, dependencies, changesBetween);
			return bump ? [bump] : [];
		})
	);
}

export function planApplication(
	app: string,
	head: string,
	graph: ProjectGraph,
	files: ProjectFiles,
	changesBetween: ChangePaths
): { planned?: PlannedRelease; homepageTag?: string } {
	const latest = appTags(app, head)[0];
	const tags = appTags(app);
	if (!latest && !tags.length) {
		const tag = `${app}@0.0.0`;
		return { planned: { app, tag, bump: 'none' }, homepageTag: app === 'homepage' ? tag : undefined };
	}
	const newer = supersedingTag(tags, latest, head);
	if (newer) {
		console.log('Skipping superseded checkout for ' + app + ' (' + newer + ')');
		return {};
	}
	if (!latest) throw new Error('No reachable initial tag for ' + app);
	const base = git('rev-parse', latest + '^{commit}');
	if (base === head) return { homepageTag: app === 'homepage' ? latest : undefined };
	const bump = applicationBump(app, base, head, graph, files, changesBetween);
	if (bump === 'none') return {};
	const tag = app + '@' + nextVersion(latest.slice(app.length + 1), bump);
	if (tags.includes(tag)) throw new Error('Version already exists outside this history: ' + tag);
	return { planned: { app, tag, bump }, homepageTag: app === 'homepage' ? tag : undefined };
}

function publish(planned: PlannedRelease[], head: string): void {
	if (!planned.length) return;
	// Local tags let the build read its final version. Publish the refs together only after all builds pass.
	const localTags: string[] = [];
	try {
		for (const { tag } of planned) {
			git('tag', tag, head);
			localTags.push(tag);
		}
		execFileSync(
			process.execPath,
			[require.resolve('nx/bin/nx.js'), 'run-many', '-t', 'build', '-p', ...planned.map(({ app }) => app)],
			{ stdio: 'inherit' }
		);
		if (workingTreeChanges().length) throw new Error('Build changed the source checkout');
		git('push', '--atomic', 'origin', ...localTags.map((tag) => 'refs/tags/' + tag));
	} catch (error) {
		for (const tag of localTags) git('tag', '-d', tag);
		throw error;
	}
}

function writeOutputs(planned: PlannedRelease[], homepageTag: string, head: string): void {
	if (process.env['GITHUB_OUTPUT']) appendFileSync(process.env['GITHUB_OUTPUT'], 'homepage_tag=' + homepageTag + '\n');
	if (!process.env['GITHUB_STEP_SUMMARY']) return;
	appendFileSync(
		process.env['GITHUB_STEP_SUMMARY'],
		'### App versions\n\n' +
			(planned.length ? planned.map(({ tag }) => '- `' + tag + '` at `' + head + '`').join('\n') : 'No new tags') +
			'\n'
	);
}

export async function releaseApps(applyRelease = apply): Promise<void> {
	const head = git('rev-parse', 'HEAD');
	validateCheckout(head, applyRelease);
	const graph = await createProjectGraphAsync();
	const files = readFileMapCache()?.fileMap.projectFileMap;
	if (!files) throw new Error('Nx did not generate the project file map');
	const apps = releaseApplications(graph);
	const planned: PlannedRelease[] = [];
	let homepageTag = '';
	const changesBetween = cachedChanges(graph);
	for (const app of apps) {
		const result = planApplication(app, head, graph, files, changesBetween);
		if (result.planned) planned.push(result.planned);
		if (result.homepageTag) homepageTag = result.homepageTag;
	}

	console.log(JSON.stringify({ head, planned }, null, 2));
	if (!applyRelease) return;
	publish(planned, head);
	writeOutputs(planned, homepageTag, head);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	void releaseApps().catch((error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	});
}
