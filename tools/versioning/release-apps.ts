/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { createProjectGraphAsync } from '@nx/devkit';
import { readFileMapCache } from '@nx/devkit/internal';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { appTags, git, nextVersion, workingTreeChanges } from './git-version';
import { changeBump, changedProductPaths, graphDependencies, projectTouched } from './release-impact';
import { highest, type Bump } from './version-rules';

const apply = process.argv.includes('--apply');
if (process.argv.slice(2).some((arg) => arg !== '--apply' && arg !== '--dry-run')) {
	throw new Error('Usage: tsx tools/versioning/release-apps.ts [--dry-run | --apply]');
}

function isAncestor(before: string, after: string): boolean {
	const result = spawnSync('git', ['merge-base', '--is-ancestor', before, after], { encoding: 'utf8' });
	if (result.error) throw result.error;
	if (result.status !== 0 && result.status !== 1) throw new Error(result.stderr || 'Git ancestry check failed');
	return result.status === 0;
}

async function main() {
	const head = git('rev-parse', 'HEAD');
	if (git('rev-parse', '--is-shallow-repository') === 'true') throw new Error('Full Git history is required');
	if (apply) {
		if (workingTreeChanges().length) throw new Error('Tagging requires a clean checkout');
		git('fetch', '--tags', 'origin', 'refs/heads/main:refs/remotes/origin/main');
		if (!isAncestor(head, 'refs/remotes/origin/main')) throw new Error('Expected a commit on main');
	}

	const graph = await createProjectGraphAsync();
	const files = readFileMapCache()?.fileMap.projectFileMap;
	if (!files) throw new Error('Nx did not generate the project file map');
	const apps = Object.values(graph.nodes)
		.filter((node) => node.type === 'app' && node.data.tags?.includes('release:app'))
		.map((node) => node.name)
		.sort();
	if (!apps.length) throw new Error('No release applications in the Nx graph');
	const planned: { app: string; tag: string; bump: Bump }[] = [];
	let homepageTag = '';
	const changes = new Map<string, ReturnType<typeof changedProductPaths>>();
	const changesBetween = (base: string, end: string) => {
		const key = base + '..' + end;
		if (!changes.has(key)) changes.set(key, changedProductPaths(base, end, graph));
		return changes.get(key)!;
	};

	const initialVersions: Readonly<Record<string, string>> = {
		'stream-ui': '0.20.0',
		'stream-server': '0.9.0'
	};

	for (const app of apps) {
		const latest = appTags(app, head)[0];
		const all = appTags(app);
		if (!latest && !all.length) {
			const tag = `${app}@${initialVersions[app] ?? '0.0.0'}`;
			planned.push({ app, tag, bump: 'none' });

			if (app === 'homepage') homepageTag = tag;
			continue;
		}
		const newer = all.slice(0, latest ? all.indexOf(latest) : all.length).find((tag) => isAncestor(head, tag + '^{commit}'));
		if (newer) {
			console.log('Skipping superseded checkout for ' + app + ' (' + newer + ')');
			continue;
		}
		if (!latest) throw new Error('No reachable initial tag for ' + app);
		const base = git('rev-parse', latest + '^{commit}');
		if (base === head) {
			if (app === 'homepage') homepageTag = latest;
			continue;
		}
		const dependencies = graphDependencies(graph, files, app);
		const relevant = (path: string) => projectTouched(graph, dependencies, path);
		const netPaths = new Set(changesBetween(base, head).filter(relevant));
		if (!netPaths.size) continue;

		const bumps: Bump[] = [];
		for (const sha of git('rev-list', '--first-parent', base + '..' + head).split('\n')) {
			const [parent, ...merged] = git('show', '-s', '--format=%P', sha).split(' ');
			const integration = new Set(changesBetween(parent, sha).filter((path) => netPaths.has(path)));
			if (!integration.size) continue;
			const message = git('show', '-s', '--format=%B', sha);
			if (merged.length === 0 || /^(?:[a-z]+)(?:\([^)]+\))?!?:\s/im.test(message)) {
				bumps.push(changeBump(message, graph, dependencies));
				continue;
			}
			const side = git('rev-list', '--no-merges', ...merged, '^' + parent);
			const partBumps = side
				.split('\n')
				.filter(Boolean)
				.flatMap((commit) =>
					changesBetween(commit + '^', commit).some((path) => integration.has(path))
						? [changeBump(git('show', '-s', '--format=%B', commit), graph, dependencies)]
						: []
				);
			bumps.push(partBumps.length ? highest(partBumps) : 'patch');
		}

		const bump = highest(bumps);
		if (bump === 'none') continue;
		const tag = app + '@' + nextVersion(latest.slice(app.length + 1), bump);
		if (all.includes(tag)) throw new Error('Version already exists outside this history: ' + tag);
		planned.push({ app, tag, bump });
		if (app === 'homepage') homepageTag = tag;
	}

	console.log(JSON.stringify({ head, planned }, null, 2));
	if (!apply) return;
	if (planned.length) {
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
	if (process.env['GITHUB_OUTPUT']) appendFileSync(process.env['GITHUB_OUTPUT'], 'homepage_tag=' + homepageTag + '\n');
	if (process.env['GITHUB_STEP_SUMMARY']) {
		appendFileSync(
			process.env['GITHUB_STEP_SUMMARY'],
			'### App versions\n\n' +
				(planned.length ? planned.map(({ tag }) => '- `' + tag + '` at `' + head + '`').join('\n') : 'No new tags') +
				'\n'
		);
	}
}

void main().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
