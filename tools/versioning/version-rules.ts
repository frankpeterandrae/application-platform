/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { ProductFiles } from '../nx-plugins/storybook/src/product-files';

export type Bump = 'none' | 'patch' | 'minor' | 'major';
export type Version = [number, number, number];

export interface ChangeRule {
	bump: Bump;
	scope?: string;
	uncertain: boolean;
}

const rank: Record<Bump, number> = { none: 0, patch: 1, minor: 2, major: 3 };

export function highest(bumps: readonly Bump[]): Bump {
	return bumps.reduce<Bump>((result, bump) => (rank[bump] > rank[result] ? bump : result), 'none');
}

export function increment([major, minor, patch]: Version, bump: Bump): Version {
	switch (bump) {
		case 'major':
			return [major + 1, 0, 0];
		case 'minor':
			return [major, minor + 1, 0];
		case 'patch':
			return [major, minor, patch + 1];
		default:
			return [major, minor, patch];
	}
}

export function classify(message: string, historical = false): ChangeRule[] {
	const rules: ChangeRule[] = [];
	for (const line of message.trim().split(/\r?\n/)) {
		const match = /^(?:[-*]\s+)?([a-z]+)(?:\(([^)]+)\))?(!)?:\s+/i.exec(line.trim());
		if (!match) continue;
		const [, type, scope, breaking] = match;
		const raw = type.toLowerCase();
		const kind = historical && raw === 'feature' ? 'feat' : historical && raw === 'chor' ? 'chore' : raw;
		const bump: Bump = breaking
			? 'major'
			: kind === 'feat'
				? 'minor'
				: ['docs', 'test', 'ci', 'style'].includes(kind)
					? 'none'
					: 'patch';
		rules.push({ bump, scope, uncertain: !['feat', 'fix', 'perf', 'refactor', 'chore', 'docs', 'test', 'ci', 'style'].includes(kind) });
	}
	if (/^BREAKING[ -]CHANGE:\s*/m.test(message)) {
		if (rules.length === 1) return [{ ...rules[0], bump: 'major' }];
		rules.push({ bump: 'major', uncertain: rules.length > 1 });
	}
	if (rules.length) return rules;
	if (historical) {
		const subject = message.trim().split(/\r?\n/)[0];
		if (/^(?:add|update|remove|fix)\s+(?:copyright|sonarlint|jsdoc linting)\b/i.test(subject) || /^unify test setup\b/i.test(subject)) {
			return [{ bump: 'none', uncertain: true }];
		}
		if (/^add\s+(?:end-to-end|e2e|unit)\s+test/i.test(subject)) return [{ bump: 'patch', uncertain: true }];
		if (/^(?:add|introduce|implement)\s+/i.test(subject)) return [{ bump: 'minor', uncertain: true }];
	}
	return [{ bump: 'patch', uncertain: true }];
}

export function isProductPath(file: string, assets: ReturnType<typeof ProductFiles.assets> = []): boolean {
	if (ProductFiles.isPublishedMdx(file, assets)) return true;
	if (ProductFiles.isStorybook(file)) return false;
	const path = file.toLowerCase();
	const name = path.split('/').pop() ?? '';
	return !(
		/(^|\/)(?:docs?|tests?|__tests__|__mocks__|test-result|coverage|\.github|\.husky|node_modules|dist)(\/|$)/.test(path) ||
		/(?:-e2e)(\/|$)/.test(path) ||
		/(^|\/)(?:shared-node-test|testing|test-utils|test-helpers|\.sonarlint|\.idea|\.vscode)(\/|$)/.test(path) ||
		/\.(?:spec|test|stories)\.[^.]+$/.test(name) ||
		/^(?:test-setup|setup-tests|vitest\.config|jest\.config|playwright\.config|eslint\.config|\.eslintrc|\.stylelintrc|tsconfig\.spec|tsconfig\.test)/.test(
			name
		) ||
		/^(?:readme|changelog|license|contributing)(?:\.|$)/.test(name) ||
		/\.(?:md|mdx|snap)$/.test(name) ||
		['.gitignore', '.editorconfig', '.prettierrc', '.prettierignore', 'sonar-project.properties', 'tsconfig.editor.json'].includes(name)
	);
}

export function closure(roots: Iterable<string>, graph: ReadonlyMap<string, ReadonlySet<string>>): Set<string> {
	const result = new Set(roots);
	const queue = [...result];
	while (queue.length) {
		const root = queue.pop()!;
		for (const dependency of graph.get(root) ?? []) {
			if (!result.has(dependency)) {
				result.add(dependency);
				queue.push(dependency);
			}
		}
	}
	return result;
}

export function chooseBump(
	rules: readonly ChangeRule[],
	scopes: ReadonlySet<string>,
	knownScopes: ReadonlySet<string>
): { bump: Bump; uncertain: boolean } {
	const applicable = rules.filter((rule) => !rule.scope || scopes.has(rule.scope) || !knownScopes.has(rule.scope));
	if (!applicable.length) return { bump: 'patch', uncertain: true };
	return {
		bump: highest(applicable.map((rule) => rule.bump)),
		uncertain: applicable.some((rule) => rule.uncertain || (!!rule.scope && !knownScopes.has(rule.scope)))
	};
}

/** Indirect dependency updates do not imply a new app feature or breaking API. */
export function appBump(bump: Bump, direct: boolean): Bump {
	return !direct && bump !== 'none' ? 'patch' : bump;
}

/** Conservative comparison of leading copyright/license blocks only. */
export function withoutCopyright(source: string): string {
	return source
		.replace(/^(?:\uFEFF)?(\s*(?:<\?php\s*)?)(?:\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)/, (block, prefix: string) =>
			/\bcopyright\b/i.test(block) && !/@(?:ts-|vite|angular)|eslint/i.test(block) ? prefix : block
		)
		.trim();
}

export type ImpactKind = 'direct' | 'product-library' | 'shared';

/** Only called for changed projects reachable in the historical dependency graph. */
export function impactKind(app: string, appRoots: readonly string[], touchedRoots: Iterable<string>): ImpactKind {
	const productRoots: Record<string, string[]> = {
		homepage: ['libs/homepage', 'libs/colour-rack'],
		starmap: ['libs/starmap'],
		'z21-ui': ['libs/z21-suite'],
		'z21-server': ['libs/z21-suite'],
		'stream-overlay-ui': ['libs/stream-overlay'],
		'stream-overlay-server': ['libs/stream-overlay']
	};
	const roots = [...touchedRoots];
	if (roots.some((root) => appRoots.includes(root))) return 'direct';
	if (roots.some((root) => (productRoots[app] ?? []).some((prefix) => root === prefix || root.startsWith(prefix + '/'))))
		return 'product-library';
	return 'shared';
}

export function highestImpact(a: ImpactKind, b: ImpactKind): ImpactKind {
	const priority: Record<ImpactKind, number> = { shared: 0, 'product-library': 1, direct: 2 };
	return priority[a] >= priority[b] ? a : b;
}
