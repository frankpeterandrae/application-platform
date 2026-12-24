import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readlinkSync } from 'node:fs';

import { BuildInputs } from './build-inputs';
import { gitExecutable } from './git-executable';
import { increment, type Bump, type Version } from './version-rules';

export function git(...args: string[]): string {
	return execFileSync(gitExecutable, args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 }).trimEnd();
}

const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function parseVersion(version: string): Version | undefined {
	const match = stable.exec(version);
	if (!match) return;
	const parts = match.slice(1).map(Number) as Version;
	return parts.every(Number.isSafeInteger) ? parts : undefined;
}

export function nextVersion(version: string, bump: Bump): string {
	const parts = parseVersion(version);
	if (!parts) throw new Error('Invalid version ' + version);
	return increment(parts, bump).join('.');
}

export function appTags(app: string, ref?: string): string[] {
	const reachability = ref ? ['--merged', ref] : [];
	return git('tag', '--list', '--sort=-version:refname', ...reachability, app + '@*')
		.split('\n')
		.filter((tag) => parseVersion(tag.slice(app.length + 1)));
}

/** Full checkout status for releases, independent of user-level status preferences. */
export function workingTreeChanges(): string[] {
	return git('status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all', '--ignore-submodules=none')
		.split('\0')
		.filter(Boolean);
}

export async function sourceState(app: string) {
	const commit = git('rev-parse', 'HEAD');
	const changes = workingTreeChanges();
	if (!changes.length) return { commit };
	const relevant = await BuildInputs.current(app);
	const hash = createHash('sha256');
	let dirty = false;
	for (const entry of changes) {
		const path = entry.slice(3);
		if (!relevant(path)) continue;
		dirty = true;
		const stat = lstatSync(path, { throwIfNoEntry: false });
		hash.update(JSON.stringify([entry, stat?.mode]));
		if (stat?.isFile() || stat?.isSymbolicLink()) {
			const content = stat.isSymbolicLink() ? readlinkSync(path) : readFileSync(path);
			hash.update(createHash('sha256').update(content).digest());
		}
	}
	return { commit, dirty: dirty ? hash.digest('hex') : undefined };
}

export async function buildVersion(app: string) {
	const { commit, dirty } = await sourceState(app);
	const tag = appTags(app, commit)[0];
	const base = tag?.slice(app.length + 1) ?? '0.0.0';
	const exact = !dirty && tag && git('rev-parse', tag + '^{commit}') === commit;
	const version = exact ? base : `${base}-dev+g${commit}${dirty ? '.dirty.' + dirty : ''}`;
	return { app, version, commit };
}
