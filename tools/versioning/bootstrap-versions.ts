/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */
import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';
import ts from 'typescript';
import {
	appBump,
	chooseBump,
	classify,
	closure,
	highest,
	highestImpact,
	impactKind,
	increment,
	isProductPath,
	withoutCopyright,
	type Bump,
	type ImpactKind,
	type Version
} from './version-rules';

type Json = Record<string, unknown>;
type Project = { root: string; name: string; config: Json };
type App = { name: string; roots: string[]; aliases?: string[] };
type Event = {
	sha: string;
	date: string;
	subject: string;
	bump: Bump;
	uncertain: boolean;
	reason?: string;
	direct: boolean;
	impactKind: ImpactKind;
	projects: string[];
};
type Result = {
	name: string;
	version: Version;
	firstCommit?: string;
	firstDate?: string;
	roots: Set<string>;
	counts: Record<'major' | 'minor' | 'patch', number>;
	events: Event[];
};
type Impact = { scopes: Set<string>; kind: ImpactKind; projects: Set<string> };
type Snapshot = {
	files: Map<string, string>;
	projects: Map<string, Project>;
	apps: Map<string, string[]>;
	graph: Map<string, Set<string>>;
	external: Map<string, Set<string>>;
	inputs: Map<string, Set<string>>;
	dependencies: Map<string, string>;
	warnings: string[];
};

const apps: App[] = [
	{ name: 'homepage', roots: ['apps/homepage', 'apps/frankpeterandrae.de'], aliases: ['frankpeterandrae.de'] },
	{ name: 'php-api', roots: ['apps/php-api'] },
	{ name: 'starmap', roots: ['apps/starmap'] },
	{ name: 'stream-overlay-ui', roots: ['apps/stream-overlay-ui'] },
	{ name: 'stream-overlay-server', roots: ['apps/stream-overlay-server'] },
	{ name: 'z21-ui', roots: ['apps/z21-ui'] },
	{ name: 'z21-server', roots: ['apps/z21-server'] },
	{
		name: 'paint-selector-plugin',
		roots: ['apps/streamdeck/paint-selector-plugin', 'apps/paint-selector-plugin', 'apps/stream-deck-paint-selector'],
		aliases: ['stream-deck-paint-selector']
	},
	{
		name: 'streamdeck-yamaha-tsr700',
		roots: ['apps/streamdeck/yamaha-tsr700', 'apps/streamdeck-yamaha-tsr700', 'apps/yamaha-tsr700'],
		aliases: ['yamaha-tsr700']
	}
];

const maxBuffer = 128 * 1024 * 1024;
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
function git(args: string[]): string {
	return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer }).trimEnd();
}

const textCache = new Map<string, string>();
function loadBlobs(shas: Iterable<string>): void {
	const missing = [...new Set(shas)].filter((sha) => !textCache.has(sha));
	for (let i = 0; i < missing.length; i += 100) {
		const ids = missing.slice(i, i + 100);
		const data = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: ids.join('\n') + '\n', maxBuffer });
		let offset = 0;
		for (const sha of ids) {
			const end = data.indexOf(10, offset);
			const header = data.subarray(offset, end).toString('utf8').split(' ');
			if (header[0] !== sha || header[1] !== 'blob') throw new Error('Cannot read blob ' + sha);
			const size = Number(header[2]);
			offset = end + 1;
			textCache.set(sha, data.subarray(offset, offset + size).toString('utf8'));
			offset += size + 1;
		}
	}
}

function tree(ref: string): Map<string, string> {
	const result = new Map<string, string>();
	for (const item of git(['ls-tree', '-r', '-z', ref]).split('\0').filter(Boolean)) {
		const tab = item.indexOf('\t');
		const [, type, sha] = item.slice(0, tab).split(' ');
		if (type === 'blob') result.set(item.slice(tab + 1), sha);
	}
	return result;
}

function text(files: Map<string, string>, path: string): string {
	const sha = files.get(path);
	if (!sha) return '';
	loadBlobs([sha]);
	return textCache.get(sha) ?? '';
}

function object(value: unknown): Json {
	return value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : {};
}

function json(content: string, path: string, warnings: string[]): Json {
	if (!content) return {};
	const parsed = ts.parseConfigFileTextToJson(path, content);
	if (parsed.error) {
		warnings.push('Cannot parse ' + path);
		return {};
	}
	return object(parsed.config);
}

function under(path: string, directory: string): boolean {
	return path === directory || path.startsWith(directory + '/');
}

function owner(path: string, roots: readonly string[]): string | undefined {
	return roots.find((directory) => under(path, directory));
}

function packageName(specifier: string): string {
	return specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0];
}

function projectConfig(config: Json): Json {
	const targets = object(config['targets'] ?? config['architect']);
	const productTargets = Object.fromEntries(
		Object.entries(targets).filter(([name]) => !/^(?:test|lint|e2e|typecheck|stylelint|serve|preview|watch)(?:$|-)/i.test(name))
	);
	return { implicitDependencies: config['implicitDependencies'] ?? [], targets: productTargets };
}

const referencesCache = new Map<string, string[]>();
function references(sha: string, file: string): string[] {
	const kind = /\.(?:[cm]?[jt]sx?)$/i.test(file) ? 'script' : 'other';
	const key = kind + ':' + sha;
	const cached = referencesCache.get(key);
	if (cached) return cached;
	const source = textCache.get(sha) ?? '';
	const refs = new Set<string>();
	if (kind === 'script') {
		for (const entry of ts.preProcessFile(source, true, true).importedFiles) refs.add(entry.fileName);
	}
	for (const match of source.matchAll(/@(?:use|forward|import)\s+["']([^"']+)["']/g)) refs.add(match[1]);
	// Do not treat arbitrary strings in source/JSON as dependency edges.
	const result = [...refs];
	referencesCache.set(key, result);
	return result;
}

function snapshot(ref: string): Snapshot {
	const files = tree(ref);
	const warnings: string[] = [];
	const configs = [...files.keys()].filter((file) => /^(?:apps|libs)\/.*\/project\.json$/.test(file));
	const sourceFiles = [...files.keys()].filter(
		(file) => /^(?:apps|libs)\//.test(file) && isProductPath(file) && /\.(?:[cm]?[jt]sx?|scss|sass|css|html|php|json)$/i.test(file)
	);
	const workspaceFiles = ['workspace.json', 'angular.json', 'tsconfig.base.json', 'tsconfig.json', 'package.json'];
	loadBlobs([...configs, ...sourceFiles, ...workspaceFiles].flatMap((file) => (files.has(file) ? [files.get(file)!] : [])));
	const projects = new Map<string, Project>();
	for (const file of configs) {
		const config = json(text(files, file), file, warnings);
		const directory = posix.dirname(file);
		projects.set(directory, { root: directory, name: String(config['name'] ?? posix.basename(directory)), config });
	}
	for (const file of ['workspace.json', 'angular.json']) {
		const workspace = json(text(files, file), file, warnings);
		for (const [name, value] of Object.entries(object(workspace['projects']))) {
			const config = object(value);
			const directory = typeof value === 'string' ? value : config['root'];
			if (typeof directory !== 'string' || !/^(?:apps|libs)\//.test(directory)) continue;
			if (!projects.has(directory)) projects.set(directory, { root: directory, name, config });
		}
	}
	const aliases = new Map<string, string[]>();
	for (const file of ['tsconfig.json', 'tsconfig.base.json']) {
		const config = json(text(files, file), file, warnings);
		for (const [alias, value] of Object.entries(object(object(config['compilerOptions'])['paths']))) {
			if (!Array.isArray(value)) continue;
			const paths = value.filter((path): path is string => typeof path === 'string').map((path) => path.replace(/^\.\//, ''));
			aliases.set(alias, paths);
			for (const path of paths) {
				const match = /^(libs\/.+?)\/src(?:\/|$)/.exec(path);
				if (match && !projects.has(match[1])) {
					projects.set(match[1], { root: match[1], name: posix.basename(match[1]), config: {} });
					warnings.push('Inferred library root from tsconfig: ' + match[1]);
				}
			}
		}
	}
	const appRoots = new Map<string, string[]>();
	for (const app of apps) {
		const names = new Set([app.name, ...(app.aliases ?? [])]);
		const candidates = new Set([
			...app.roots,
			...[...projects.values()].filter((project) => names.has(project.name)).map((project) => project.root)
		]);
		const present = [...candidates].filter((directory) => [...files.keys()].some((file) => under(file, directory)));
		if (!present.length) continue;
		appRoots.set(app.name, present);
		for (const directory of present) {
			if (!projects.has(directory)) {
				projects.set(directory, { root: directory, name: app.name, config: {} });
				if (app.name !== 'php-api') warnings.push('App root inferred from path: ' + directory);
			}
		}
		if (present.length > 1) warnings.push('Multiple roots for ' + app.name + ': ' + present.join(', '));
	}
	const roots = [...projects.keys()].sort((a, b) => b.length - a.length);
	const names = new Map([...projects.values()].map((project) => [project.name, project.root]));
	const graph = new Map(roots.map((directory) => [directory, new Set<string>()]));
	const external = new Map(roots.map((directory) => [directory, new Set<string>()]));
	const inputs = new Map(roots.map((directory) => [directory, new Set<string>()]));

	function addReference(directory: string, file: string, specifier: string): void {
		const spec = specifier.replace(/^~/, '');
		const resolved: string[] = [];
		if (spec.startsWith('.')) resolved.push(posix.normalize(posix.join(posix.dirname(file), spec)));
		else if (/^(?:apps|libs|scripts|tools)\//.test(spec)) resolved.push(spec);
		else {
			for (const [alias, paths] of aliases) {
				if (alias === spec) resolved.push(...paths);
				else if (alias.endsWith('*') && spec.startsWith(alias.slice(0, -1))) {
					resolved.push(...paths.map((path) => path.replace('*', spec.slice(alias.length - 1))));
				}
			}
			const namedRoot = names.get(spec);
			if (namedRoot) resolved.push(namedRoot);
			if (!resolved.length && !spec.startsWith('/') && !spec.includes(':')) external.get(directory)!.add(packageName(spec));
		}
		for (const path of resolved) {
			const dependency = owner(path, roots);
			if (dependency && dependency !== directory) graph.get(directory)!.add(dependency);
			else if (/^(?:scripts|tools)\//.test(path)) inputs.get(directory)!.add(path);
		}
	}

	for (const file of sourceFiles) {
		const directory = owner(file, roots);
		if (!directory || file.endsWith('/project.json')) continue;
		for (const ref of references(files.get(file)!, file)) addReference(directory, file, ref);
	}
	for (const project of projects.values()) {
		const config = projectConfig(project.config);
		const collect = (value: unknown): void => {
			if (typeof value === 'string') {
				for (const match of value.matchAll(/(?:apps|libs|scripts|tools)\/[a-zA-Z0-9_./-]+/g)) {
					addReference(project.root, project.root + '/project.json', match[0]);
				}
				if (names.has(value)) addReference(project.root, project.root + '/project.json', value);
			} else if (Array.isArray(value)) value.forEach(collect);
			else if (value && typeof value === 'object') Object.values(value).forEach(collect);
		};
		collect(config);
	}
	for (const project of projects.values()) {
		if (
			project.root.startsWith('apps/') &&
			!project.root.endsWith('-e2e') &&
			![...appRoots.values()].some((paths) => paths.includes(project.root))
		) {
			warnings.push('Unmapped historical application: ' + project.name + ' (' + project.root + ')');
		}
	}
	const pkg = json(text(files, 'package.json'), 'package.json', warnings);
	const dependencies = new Map<string, string>();
	for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
		for (const [name, version] of Object.entries(object(pkg[field]))) dependencies.set(name, String(version));
	}
	return { files, projects, apps: appRoots, graph, external, inputs, dependencies, warnings };
}

function changedFiles(before: string | undefined, after: string): string[] {
	const args = before
		? ['diff', '--name-only', '-z', '--no-renames', before, after]
		: ['diff-tree', '--root', '-r', '--no-commit-id', '--name-only', '-z', '--no-renames', after];
	return git(args).split('\0').filter(Boolean);
}

function productFiles(paths: string[], before: Snapshot | undefined, after: Snapshot): string[] {
	return paths.filter((file) => {
		if (!isProductPath(file)) return false;
		if (before?.files.has(file) && after.files.has(file) && /\.(?:[cm]?[jt]sx?|php|scss|css|html|svg)$/i.test(file)) {
			const oldText = text(before.files, file);
			const newText = text(after.files, file);
			if (withoutCopyright(oldText) === withoutCopyright(newText)) return false;
		}
		if (file.endsWith('/project.json') && before?.files.has(file) && after.files.has(file)) {
			const directory = posix.dirname(file);
			return (
				JSON.stringify(projectConfig(before.projects.get(directory)?.config ?? {})) !==
				JSON.stringify(projectConfig(after.projects.get(directory)?.config ?? {}))
			);
		}
		return true;
	});
}

function impacts(paths: readonly string[], before: Snapshot | undefined, after: Snapshot): Map<string, Impact> {
	const result = new Map<string, Impact>();
	const changedPackages = new Set<string>();
	if (paths.includes('package.json')) {
		for (const name of new Set([...(before?.dependencies.keys() ?? []), ...after.dependencies.keys()])) {
			if (before?.dependencies.get(name) !== after.dependencies.get(name)) changedPackages.add(name);
		}
	}
	for (const state of [before, after]) {
		if (!state) continue;
		const roots = [...state.projects.keys()].sort((a, b) => b.length - a.length);
		const touched = new Set<string>();
		const directTouched = new Set<string>();
		for (const file of paths) {
			const directory = owner(file, roots);
			if (directory) {
				touched.add(directory);
				directTouched.add(directory);
			}
			for (const [project, inputs] of state.inputs) {
				if ([...inputs].some((input) => under(file, input))) {
					touched.add(project);
					directTouched.add(project);
				}
			}
		}
		for (const [project, dependencies] of state.external) {
			if ([...changedPackages].some((name) => dependencies.has(name))) touched.add(project);
		}
		for (const [app, directories] of state.apps) {
			const dependencies = closure(directories, state.graph);
			const relevant = [...touched].filter((directory) => dependencies.has(directory));
			if (!relevant.length) continue;
			const impact = result.get(app) ?? { scopes: new Set<string>(), kind: 'shared' as ImpactKind, projects: new Set<string>() };
			impact.scopes.add(app);
			impact.kind = highestImpact(
				impact.kind,
				impactKind(
					app,
					directories,
					relevant.filter((directory) => directTouched.has(directory))
				)
			);
			for (const directory of relevant) {
				impact.scopes.add(state.projects.get(directory)?.name ?? directory);
				impact.scopes.add(posix.basename(directory));
				impact.projects.add(directory);
			}
			result.set(app, impact);
		}
	}
	return result;
}

function commitInfo(sha: string): { date: string; message: string; subject: string; parents: string[] } {
	const [date, parents, message] = git(['show', '-s', '--format=%aI%x00%P%x00%B', sha]).split('\0');
	return { date, message: message ?? '', subject: (message ?? '').split(/\r?\n/)[0], parents: parents.split(' ').filter(Boolean) };
}

function manifestVersions(state: Snapshot, name: string): Record<string, string> {
	const result: Record<string, string> = {};
	for (const file of state.files.keys()) {
		if (!(state.apps.get(name) ?? []).some((directory) => under(file, directory))) continue;
		if (!/(?:^|\/)(?:package|manifest|tauri\.conf)\.json$/.test(file)) continue;
		const config = json(text(state.files, file), file, []);
		const version = config['version'] ?? config['Version'];
		if (typeof version === 'string') result[file] = version;
	}
	return result;
}

function main(): void {
	const args = process.argv.slice(2);
	const index = args.indexOf('--ref');
	if (
		args.some((arg, i) => arg !== '--json' && arg !== '--ref' && (index === -1 || i !== index + 1)) ||
		(index !== -1 && (!args[index + 1] || args[index + 1].startsWith('-')))
	) {
		throw new Error('Usage: tsx tools/versioning/bootstrap-versions.ts [--ref main] [--json]');
	}
	if (git(['rev-parse', '--is-shallow-repository']) === 'true') throw new Error('Full Git history is required; shallow clone detected.');
	const ref = index === -1 ? 'main' : args[index + 1];
	const sha = git(['rev-parse', '--verify', '--end-of-options', ref + '^{commit}']);
	const commits = git(['rev-list', '--first-parent', '--reverse', sha]).split('\n').filter(Boolean);
	const results = new Map<string, Result>(
		apps.map((app) => [
			app.name,
			{ name: app.name, version: [0, 1, 0], roots: new Set(), counts: { major: 0, minor: 0, patch: 0 }, events: [] }
		])
	);
	const warnings = new Map<string, { first: string; last: string; count: number }>();
	const warn = (message: string, commit: string): void => {
		const prior = warnings.get(message);
		warnings.set(message, { first: prior?.first ?? commit, last: commit, count: (prior?.count ?? 0) + 1 });
	};
	const unassigned: { sha: string; files: string[]; subject: string }[] = [];
	let before: Snapshot | undefined;
	let previous: string | undefined;
	for (const commit of commits) {
		const info = commitInfo(commit);
		const after = snapshot(commit);
		for (const warning of new Set(after.warnings)) warn(warning, commit);
		const paths = productFiles(changedFiles(previous, commit), before, after);
		const affected = impacts(paths, before, after);
		const globalPaths = paths.filter(
			(file) =>
				!/^(?:apps|libs)\//.test(file) && /^(?:package(?:-lock)?\.json|nx\.json|tsconfig.*\.json|scripts\/|tools\/)/.test(file)
		);
		if (globalPaths.length) unassigned.push({ sha: commit, files: globalPaths, subject: info.subject });
		const knownScopes = new Set<string>(apps.flatMap((app) => [app.name, ...(app.aliases ?? [])]));
		for (const state of [before, after]) {
			for (const project of state?.projects.values() ?? []) {
				knownScopes.add(project.name);
				knownScopes.add(posix.basename(project.root));
			}
		}

		// Real merge: classify side commits only once and only against the net integration diff.
		const parts: { rules: ReturnType<typeof classify>; affected: Map<string, Impact> }[] = [];
		if (info.parents.length > 1 && previous) {
			const netPaths = new Set(paths);
			for (const side of git(['rev-list', '--no-merges', previous + '..' + commit])
				.split('\n')
				.filter(Boolean)) {
				const sideInfo = commitInfo(side);
				const files = changedFiles(sideInfo.parents[0], side).filter((file) => netPaths.has(file));
				if (files.length) parts.push({ rules: classify(sideInfo.message, true), affected: impacts(files, before, after) });
			}
		} else {
			parts.push({ rules: classify(info.message, true), affected });
		}

		for (const [name, directories] of after.apps) {
			const result = results.get(name)!;
			for (const directory of directories) result.roots.add(directory);
			if (!result.firstCommit) {
				result.firstCommit = commit;
				result.firstDate = info.date;
				continue;
			}
			if (!affected.has(name)) continue;
			const candidates = parts.flatMap((part) => {
				const impact = part.affected.get(name);
				if (!impact) return [];
				const app = apps.find((entry) => entry.name === name)!;
				for (const alias of app.aliases ?? []) impact.scopes.add(alias);
				const choice = chooseBump(part.rules, impact.scopes, knownScopes);
				return [
					{
						...choice,
						bump: appBump(choice.bump, impact.kind !== 'shared'),
						indirectBreaking: impact.kind === 'shared' && choice.bump === 'major'
					}
				];
			});
			const bump = candidates.length ? highest(candidates.map((candidate) => candidate.bump)) : 'patch';
			const impact = affected.get(name)!;
			const reasons: string[] = [];
			if (!candidates.length) reasons.push('Merge mapping unresolved');
			if (candidates.some((candidate) => candidate.uncertain)) reasons.push('Historical classification or scope uncertain');
			if (candidates.some((candidate) => candidate.indirectBreaking)) reasons.push('Indirect breaking change requires review');
			if (impact.kind !== 'shared' && affected.size > 1 && parts.some((part) => part.rules.some((rule) => !rule.scope)))
				reasons.push('Unscoped multi-app product change');
			if (bump === 'none') reasons.push('Excluded commit type touches product path; review if functional');
			if (bump !== 'none') {
				result.version = increment(result.version, bump);
				result.counts[bump]++;
			}
			result.events.push({
				sha: commit,
				date: info.date,
				subject: info.subject,
				bump,
				uncertain: reasons.length > 0,
				reason: reasons.length ? reasons.join('; ') : undefined,
				direct: impact.kind === 'direct',
				impactKind: impact.kind,
				projects: [...impact.projects].sort()
			});
		}
		before = after;
		previous = commit;
	}
	if (!before) throw new Error('No commits found.');
	const final = before;
	const report = {
		ref,
		sha,
		commits: commits.length,
		initialVersion: '0.1.0',
		method: 'First-parent integrations; historical static graph from project configs, TS aliases/imports, style/path references; not a historical Nx graph execution.',
		apps: [...results.values()].map((result) => ({
			name: result.name,
			version: result.firstCommit && final.apps.has(result.name) ? result.version.join('.') : null,
			firstCommit: result.firstCommit,
			firstDate: result.firstDate,
			roots: [...result.roots].sort(),
			currentRoots: final.apps.get(result.name) ?? [],
			counts: result.counts,
			relevantChanges: result.events.filter((event) => event.bump !== 'none').length,
			uncertainChanges: result.events.filter((event) => event.uncertain).length,
			directChanges: result.events.filter((event) => event.direct && event.bump !== 'none').length,
			indirectChanges: result.events.filter((event) => !event.direct && event.bump !== 'none').length,
			productLibraryChanges: result.events.filter((event) => event.impactKind === 'product-library' && event.bump !== 'none').length,
			sharedChanges: result.events.filter((event) => event.impactKind === 'shared' && event.bump !== 'none').length,
			manifestVersions: manifestVersions(final, result.name),
			events: result.events
		})),
		warnings: [...warnings].map(([message, details]) => ({ message, ...details })),
		globalChangesToReview: unassigned,
		limitations: [
			'Static graph cannot resolve arbitrary dynamic imports, runtime links, all custom build commands or historical Nx inference.',
			'Historical aliases, renamed projects and unscoped or mixed commits require review; no unsupported dependency is asserted as certain.',
			'Root lockfile, toolchain and build configuration changes are listed separately for manual assessment; only mapped runtime package/input changes are counted.',
			'Git commit message semantics are heuristic, not evidence of actual API compatibility or product maturity.'
		]
	};
	if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
	else {
		console.log('Reference: ' + sha + ' (' + commits.length + ' first-parent commits)');
		console.table(
			report.apps.map((app) => ({
				app: app.name,
				version: app.version,
				major: app.counts.major,
				minor: app.counts.minor,
				patch: app.counts.patch,
				uncertain: app.uncertainChanges,
				firstCommit: app.firstCommit?.slice(0, 12),
				manifests: Object.values(app.manifestVersions).join(', ')
			}))
		);
		console.log('Historical graph warnings: ' + report.warnings.length + '; global changes to review: ' + unassigned.length);
		console.log('Use --json for detailed evidence. No tags or files were changed.');
	}
	if (report.apps.some((app) => app.version === null)) process.exitCode = 1;
}

main();
