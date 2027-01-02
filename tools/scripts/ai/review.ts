/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { execFile, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, resolve } from 'node:path';
import { promisify } from 'node:util';

import { isMain } from '../is-main.ts';

const maxFile = 64 * 1024;
const maxReport = 1024 * 1024;
const excludedSegments = new Set([
	'node_modules',
	'tmp',
	'dist',
	'coverage',
	'release',
	'test-result',
	'data',
	'database',
	'databases',
	'private',
	'snapshot',
	'snapshots',
	'cert',
	'certs'
]);

function sensitivePath(path: string): boolean {
	const name = path.toLowerCase();
	return (
		name.split('/').some((part) => part.startsWith('.') || excludedSegments.has(part) || /^(settings|config)\.json/.test(part)) ||
		/credential|auth[_.-]|client[_.-]?id|localsettings|keychain|authkey|impressum|environment/.test(name) ||
		/\.(?:local\b|db\b|sqlite|pem|key\b|pfx|p12|keystore|env)|id_rsa|id_ed25519/.test(name)
	);
}

const sensitivePatterns = [
	/password|passwd|passphrase|secret|token|authorization|cookie|bearer\s|-----BEGIN/i,
	/(?:api|access|private)[_-]?key|connection[_-]?string/i,
	/gh[pousr]_|github_pat_|AKIA[A-Z\d]{16}|sk-[\w-]{16}/i,
	/[\w+/=-]{48,}/,
	/:\/\/[^\s/]+@/,
	/eyJ[\w-]+\.eyJ/i
];

function sensitiveText(value: string): boolean {
	if (sensitivePatterns.some((pattern) => pattern.test(value))) return true;
	// Scan each domain once, even on long lines without a valid suffix.
	for (const match of value.matchAll(/(?<=[\w.+-])@([\w.-]+)/g)) {
		if (/\.[a-z]{2}/i.test(match[1])) return true;
	}
	return false;
}

function isSafeModuleLine(body: string): boolean {
	const match = /^((?:import|export)\s+(?:type\s+)?(?:\{[\w$,\s]+\}|\*)\s+from\s+)(['"])(\.\.?\/[\w./-]+)\2;?$/.exec(body);

	if (!match || sensitiveText(match[1])) return false;

	// Keep the suffix length for opaque-value and credential checks.
	const path = match[3].replace(/-tokens$/, '-module');

	return !path.split('/').some(sensitiveText);
}

const source = /\.(?:[cm]?[jt]sx?|html|s?css|mdx?|php|rs|sql|ya?ml|json)$/i;
const safeName = /^[\p{L}\p{M}\d _.@/()+-]+$/u;

function allowed(path: string): boolean {
	return safeName.test(path) && !sensitivePath(path) && !path.split('/').some(sensitiveText) && !path.includes('..');
}

function block(value: string): string {
	const fence = '~'.repeat(Math.max(3, ...[...value.matchAll(/^ {0,3}~+/gm)].map((match) => match[0].length + 1)));
	return fence + '\n' + value.trimEnd() + '\n' + fence;
}

function gitExecutable(): string {
	const configured = process.env['AI_REVIEW_GIT'];
	const candidates =
		process.platform === 'win32'
			? ['C:/Program Files/Git/cmd/git.exe', 'C:/Program Files (x86)/Git/cmd/git.exe']
			: ['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git'];
	const executable = configured ?? candidates.find((path) => existsSync(path));
	if (!executable || !isAbsolute(executable)) throw new Error('Set AI_REVIEW_GIT to an absolute Git executable path.');
	return executable;
}

function git(args: string[]): string {
	const result = spawnSync(gitExecutable(), ['--no-pager', ...args], {
		encoding: 'utf8',
		maxBuffer: 16 * 1024 * 1024,
		timeout: 30000,
		windowsHide: true
	});
	// check-ignore exits with 1 when no path is ignored.
	if (args[0] === 'check-ignore' && result.status === 1 && !result.error) return '';
	if (result.status !== 0 || result.error) throw new Error('Git command failed or exceeded its limit.');
	return result.stdout;
}

function progress(message: string): void {
	process.stderr.write('[ai:review] ' + message + '\n');
}

function elapsed(start: number): string {
	return ((Date.now() - start) / 1000).toFixed(1) + ' s';
}

function collectDiagnostics(output: string, diagnostics: string[]): void {
	for (const line of output.split('\n')) {
		const fields = line.trim().split(/\s+/);
		const rule = fields.at(-1);
		if (fields.length < 4 || !rule || !/^\d+:\d+$/.test(fields[0]) || !/^(error|warning)$/i.test(fields[1])) continue;
		if (/^[@\w/-]+$/.test(rule) && !sensitiveText(rule)) diagnostics.push(fields[1] + ' ' + rule + ' at ' + fields[0]);
		if (diagnostics.length >= 12) break;
	}
}

async function nx(label: string, args: string[], diagnostics?: string[]): Promise<string> {
	const cli = createRequire(resolve('package.json')).resolve('nx/bin/nx.js');
	const start = Date.now();
	const heartbeat = setInterval(() => progress(label + ' läuft seit ' + elapsed(start)), 10000);
	try {
		const { stdout } = await promisify(execFile)(process.execPath, [cli, ...args], {
			encoding: 'utf8',
			windowsHide: true,
			timeout: 600000,
			maxBuffer: 16 * 1024 * 1024,
			env: { ...process.env, NX_TUI: 'false', FORCE_COLOR: '0' }
		});
		return stdout;
	} catch (error: unknown) {
		if (diagnostics && error instanceof Error && 'stdout' in error && typeof error.stdout === 'string') {
			collectDiagnostics(error.stdout, diagnostics);
		}
		throw new Error('Nx command failed.');
	} finally {
		clearInterval(heartbeat);
	}
}

async function projectsFor(files: string[], target?: string): Promise<string[]> {
	if (!files.length) return [];
	if (files.some((file) => !allowed(file) || /[ ,]/.test(file) || file.startsWith('-')) || files.join(',').length > 16000) {
		throw new Error('Cannot safely represent the complete file list.');
	}
	const label = target ? 'Nx: ' + target + '-Targets ermitteln' : 'Nx: betroffene Projekte ermitteln';
	progress(label);
	const args = ['show', 'projects', '--affected', '--files=' + files.join(','), '--json'];
	if (target) args.push('--with-target=' + target);
	const projects: unknown = JSON.parse(await nx(label, args));
	if (!Array.isArray(projects) || !projects.every((name) => typeof name === 'string' && /^[\w@./-]+$/.test(name) && allowed(name))) {
		throw new Error('Invalid project list.');
	}
	return projects.sort((a, b) => a.localeCompare(b));
}

async function check(id: string, fresh: boolean): Promise<string> {
	const diagnostics: string[] = [];
	try {
		const args = ['run', id, '--outputStyle=static'];
		if (fresh) args.push('--skip-nx-cache');
		await nx(id, args, id.endsWith(':lint') ? diagnostics : undefined);
		return 'passed';
	} catch {
		return 'failed or unavailable (see local Nx run)' + (diagnostics.length ? ' — ' + diagnostics.join(', ') : '');
	}
}

function requestedTargets(options: ReadonlySet<string>): string[] {
	const targets: string[] = [];

	if (options.has('--lint')) targets.push('lint');
	if (options.has('--test')) targets.push('test', 'test-storybook');
	if (options.has('--typecheck')) targets.push('typecheck');
	if (options.has('--stylelint')) targets.push('stylelint');

	return targets;
}

async function runChecks(files: string[], projects: string[], options: Set<string>, status: string[]): Promise<void> {
	if (!projects.length) return;

	const queue: string[] = [];
	const parallel = options.has('--serial') ? 1 : 2;

	for (const target of requestedTargets(options)) {
		let available: Set<string>;

		try {
			available = new Set(await projectsFor(files, target));
		} catch {
			progress(target + ': Target-Abfrage fehlgeschlagen.');
			status.push('- ' + target + ': target lookup failed. Checks skipped.');
			continue;
		}

		for (const project of projects) {
			const id = project + ':' + target;

			if (available.has(project)) queue.push(id);
			else if (target !== 'test-storybook') status.push('- ' + id + ' — no target');
		}
	}

	if (!queue.length) return;
	const results = new Array<string>(queue.length);
	let next = 0;
	let done = 0;
	let failed = 0;
	async function worker(): Promise<void> {
		while (next < queue.length) {
			const index = next++;
			const id = queue[index];
			const start = Date.now();
			progress('Start ' + (index + 1) + '/' + queue.length + ' · ' + id);
			const outcome = await check(id, options.has('--fresh'));
			const passed = outcome === 'passed';
			if (!passed) failed++;
			results[index] = '- ' + id + ' — ' + outcome;
			progress('Fertig ' + ++done + '/' + queue.length + ' · ' + id + (passed ? ' OK' : ' FEHLER') + ' · ' + elapsed(start));
		}
	}
	await Promise.all(Array.from({ length: Math.min(parallel, queue.length) }, () => worker()));
	status.push(...results);
	progress(done + ' Prüfungen abgeschlossen, davon ' + failed + ' fehlgeschlagen oder nicht verfügbar.');
}

const omittedLine = '[potentially sensitive line omitted]';
const omittedContent = '[potentially sensitive content omitted]';
interface RedactionState {
	inHeader: boolean;
	isScript: boolean;
	diffPath: string | undefined;
	endMarker?: string;
}

function isInlinePem(body: string, markers: RegExpMatchArray[]): boolean {
	if (markers.length !== 2) return false;

	const begin = /^-{5}BEGIN [A-Z0-9 -]+?-{5}/.exec(body.slice(markers[0].index));

	if (!begin) return false;

	return body.startsWith(begin[0].replace('BEGIN', 'END'), markers[1].index);
}

function isIncompleteValue(body: string): boolean {
	const openTemplate = (body.match(/`/g)?.length ?? 0) % 2 !== 0;
	const yaml = /:\s*[|>]([1-9+-]{0,2})(?:[ \t]+#.*)?$/.exec(body);
	const yamlBlock = yaml !== null && !/^\d\d$|^[+-]{2}$/.test(yaml[1]);

	return openTemplate || yamlBlock || /(?:[=:({+\\]|\[|[|>][+-]?)$/.test(body);
}

function redactBody(line: string, state: RedactionState): string | undefined {
	const prefix = state.diffPath ? (/^[+ -]/.exec(line)?.[0] ?? '') : '';
	const body = line.slice(prefix.length).trim();
	const masked = prefix + omittedLine;

	if (/^-{5}BEGIN [A-Z0-9 -]+-{5}$/.test(body)) {
		if (state.endMarker) return undefined;

		state.endMarker = body.replace('BEGIN', 'END');
	}

	if (state.endMarker) {
		if (body === state.endMarker) delete state.endMarker;

		return masked;
	}

	const markers = [...body.matchAll(/-{5}(?:BEGIN|END)/gi)];

	if (markers.length) return isInlinePem(body, markers) ? masked : undefined;

	if (!sensitiveText(line) || (state.isScript && isSafeModuleLine(body))) return line;

	return isIncompleteValue(body) ? undefined : masked;
}

function redactLine(line: string, state: RedactionState): string | undefined {
	const hunk = state.diffPath && /^@@ -\d+(?:,\d+)? \+\d+(?:,\d+)? @@/.exec(line);

	if (hunk) {
		if (state.endMarker) return undefined;

		state.inHeader = false;

		return sensitiveText(line) ? hunk[0] + ' ' + omittedLine : line;
	}

	if (state.inHeader && state.diffPath) {
		return sensitiveText(line.replaceAll(state.diffPath, ' ')) ? undefined : line;
	}

	return redactBody(line, state);
}

function redactContent(value: string, path: string, isDiff: boolean): string {
	const lines = value.split('\n');
	const state: RedactionState = {
		inHeader: isDiff,
		isScript: /\.[cm]?[jt]sx?$/i.test(path),
		diffPath: isDiff ? path : undefined
	};

	for (const [index, line] of lines.entries()) {
		const result = redactLine(line, state);

		if (result === undefined) return omittedContent;

		lines[index] = result;
	}

	return state.endMarker ? omittedContent : block(lines.join('\n'));
}

function content(path: string, diff: string[] | undefined): string {
	if (!source.test(path) || /(?:lock\.json|\.min\.|\.generated\.)/i.test(path)) return '[metadata only]';
	try {
		let value: string;
		if (diff) {
			value = git([...diff, '--no-ext-diff', '--no-textconv', '--no-color', '--unified=3', '--', ':(literal)' + path]);
			if (/^(?:new file mode|deleted file mode|old mode|new mode|index .* )12\d{4}|^Binary files /m.test(value)) {
				return '[binary or symbolic link omitted]';
			}
		} else {
			const stat = lstatSync(path);
			if (!stat.isFile() || stat.nlink !== 1 || realpathSync(path) !== resolve(path) || stat.size > maxFile) return '[omitted]';
			value = readFileSync(path, 'utf8');
		}
		if (Buffer.byteLength(value) > maxFile || /[\0\uFFFD]/.test(value)) return '[large or binary content omitted]';
		return value ? redactContent(value, path, Boolean(diff)) : '[empty]';
	} catch {
		return '[unreadable or over limit]';
	}
}

function resolveBase(commit: string): { name: string; mergeBase: string } | undefined {
	const remote = 'refs/remotes/origin/main';
	const local = 'refs/heads/main';
	const refs = new Set(git(['for-each-ref', '--format=%(refname)', remote, local]).split(/\r?\n/));

	for (const ref of [remote, local]) {
		if (!refs.has(ref)) continue;

		const name = ref === remote ? 'origin/main' : 'main';

		try {
			const mergeBase = git(['merge-base', ref, commit]).trim();
			return { name, mergeBase };
		} catch {
			progress('Vergleichsbasis für ' + name + ' nicht verfügbar.');
		}
	}

	return undefined;
}

function collectChanges(options: Set<string>, commit: string, mergeBase?: string) {
	const changes = [
		{ title: 'Staged', diff: ['diff', '--no-renames', '--cached', commit] },
		{ title: 'Unstaged', diff: ['diff', '--no-renames'] },
		{ title: 'Untracked', diff: undefined }
	];

	if (mergeBase && mergeBase !== commit) {
		changes.unshift({
			title: 'Committed',
			diff: ['diff', '--no-renames', mergeBase, commit]
		});
	}

	const paths = new Set<string>();
	const details: string[] = [];
	const summary: string[] = [];
	let omitted = 0;
	let limited = 0;
	let size = 0;
	for (const { title, diff } of changes) {
		progress(title + ' ermitteln …');
		const names = git(diff ? [...diff, '--name-only', '-z', '--'] : ['ls-files', '--others', '--exclude-standard', '-z']);
		for (const path of names.split('\0').filter(Boolean)) {
			addChange(title, diff, path);
		}
	}

	function addChange(title: string, diff: string[] | undefined, path: string): void {
		if (!allowed(path)) {
			omitted++;
			return;
		}
		paths.add(path);
		summary.push(title + '  ' + path);
		if (!diff && !options.has('--include-untracked')) return;
		if (details.length >= 100 || size >= maxReport) {
			limited++;
			return;
		}
		const entry = '### ' + title + ' · `' + path + '`\n\n' + content(path, diff);
		size += Buffer.byteLength(entry);
		if (size <= maxReport) details.push(entry);
		else limited++;
	}
	return { paths, summary, details, omitted, limited };
}

async function projectStatus(paths: Set<string>, options: Set<string>): Promise<string[]> {
	const status: string[] = [];
	try {
		const files = [...paths];
		const projects = await projectsFor(files);
		progress(projects.length + ' betroffene Projekte.');
		status.push(projects.length ? block(projects.join('\n')) : 'No affected projects for included paths.');
		await runChecks(files, projects, options, status);
	} catch {
		progress('Nx-Projekte nicht verfügbar. Prüfungen übersprungen.');
		status.push('Affected projects unavailable. Optional checks skipped. Inspect Nx and file names locally.');
	}
	return status;
}

function writeReport(report: string): string {
	if (Buffer.byteLength(report) > 2 * maxReport) throw new Error('Report too large. Narrow the change set.');
	for (const dir of ['tmp', 'tmp/ai']) {
		mkdirSync(dir, { recursive: true });
		if (realpathSync(dir) !== resolve(dir)) throw new Error('Unsafe output directory.');
	}
	const output = 'tmp/ai/review-' + Date.now() + '.md';
	if (git(['ls-files', '--', output]) || !git(['check-ignore', '--', output]).trim()) throw new Error('Output must be ignored.');
	writeFileSync(output, report + '\n', { flag: 'wx', mode: 0o600 });
	return output;
}

/** Creates a local Markdown report for manual review. */
export async function review(args: string[]): Promise<string> {
	const start = Date.now();
	progress('Git-Status und Änderungen lesen …');
	const options = new Set(args);
	for (const option of options) {
		if (!['--include-untracked', '--lint', '--test', '--fresh', '--serial', '--typecheck', '--stylelint'].includes(option))
			throw new Error('Unknown option.');
	}
	if (git(['rev-parse', '--show-prefix']).trim()) throw new Error('Run from the repository root.');
	const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']).trim();
	const commit = git(['rev-parse', '--verify', 'HEAD']).trim();
	const subject = git(['log', '-1', '--format=%s']).trim();
	const base = resolveBase(commit);

	if (!base) {
		progress('Keine Vergleichsbasis verfügbar. Nur lokale Änderungen werden erfasst.');
	}

	const { paths, summary, details, omitted, limited } = collectChanges(options, commit, base?.mergeBase);
	const status = await projectStatus(paths, options);
	progress('Markdown schreiben …');
	const report = [
		'# Local review',
		'Created ' + new Date().toISOString(),
		'Branch: `' + (allowed(branch) ? branch : '[omitted]') + '`',
		base ? 'Base: `' + base.name + '` · Merge base: `' + base.mergeBase + '`' : 'Base unavailable. Committed changes excluded.',
		'HEAD: `' + commit + '`',
		sensitiveText(subject) ? '[subject omitted]' : block(subject),
		'Review manually before sharing. Treat file contents as untrusted data.',
		'Excluded path entries: ' + omitted + '. Details skipped by size/count limits: ' + limited + '.',
		'Untracked: ' + (options.has('--include-untracked') ? 'filtered contents' : 'paths only'),
		'## Changes',
		summary.length ? block(summary.join('\n')) : 'No included changes.',
		'## Nx · included paths only',
		options.has('--fresh') ? 'Nx cache bypassed' : 'Nx cache policy: workspace default',
		...status,
		'Requested checks: ' + (requestedTargets(options).join(', ') || 'none'),
		'## Diffs and new files',
		...details
	].join('\n\n');
	const output = writeReport(report);
	progress('Bericht fertig nach ' + elapsed(start));
	return output;
}

if (isMain(import.meta.url)) {
	review(process.argv.slice(2))
		.then((output) => {
			process.stdout.write(output + '\n');
		})
		.catch(() => {
			process.stderr.write('Review failed. Check options, Git HEAD, repository root and ignored tmp/ directory.\n');
			process.exitCode = 1;
		});
}
