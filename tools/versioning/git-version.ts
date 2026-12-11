import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { increment, type Bump, type Version } from './version-rules';

export function git(...args: string[]): string {
	return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 }).trimEnd();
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

export function sourceState() {
	const commit = git('rev-parse', 'HEAD');
	// Match the Storybook exclusions in the Nx production input for both metadata and its cache key.
	const paths = ['--', '.', ':(exclude,glob)**/*.stories.ts', ':(exclude,glob)**/*.mdx'];
	const status = git('status', '--porcelain=v1', '-z', '--untracked-files=all', ...paths);
	const hash = createHash('sha256').update(status);
	if (status) {
		hash.update(git('diff', '--no-ext-diff', '--binary', 'HEAD', ...paths));
		for (const file of git('ls-files', '-z', '--others', '--exclude-standard', ...paths)
			.split('\0')
			.filter(Boolean)) {
			const content = lstatSync(file).isSymbolicLink() ? readlinkSync(file) : readFileSync(file);
			hash.update(JSON.stringify(file)).update(createHash('sha256').update(content).digest());
		}
	}
	return { commit, dirty: status ? hash.digest('hex') : undefined };
}

export function buildVersion(app: string) {
	const { commit, dirty } = sourceState();
	const tag = appTags(app, commit)[0];
	const base = tag?.slice(app.length + 1) ?? '0.0.0';
	const exact = !dirty && tag && git('rev-parse', tag + '^{commit}') === commit;
	const version = exact ? base : `${base}-dev+g${commit}${dirty ? '.dirty.' + dirty : ''}`;
	return { app, version, commit };
}
