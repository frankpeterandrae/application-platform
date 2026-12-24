/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { isMain } from '../is-main';

const SONAR_URL = 'https://sonarcloud.io';
const PROJECT_KEY = 'frankpeterandrae_angular-apps';

interface SonarIssue {
	readonly key: string;
	readonly rule: string;
	readonly severity: string;
	readonly component: string;
	readonly line?: number;
	readonly message: string;
	readonly type?: string;
}

interface SonarIssueResponse {
	readonly issues: SonarIssue[];
	readonly paging: {
		readonly pageIndex: number;
		readonly pageSize: number;
		readonly total: number;
	};
}

export async function downloadFindings(): Promise<void> {
	const target = process.argv[2];

	if (!target) {
		throw new Error('Missing pull request number. Usage: npm run sonar:pr-findings -- <pr-number> or npm run sonar:main-findings');
	}

	const isMainBranch = target === 'main';
	if (!isMainBranch && !/^[1-9]\d*$/.test(target)) {
		throw new Error('Invalid pull request number.');
	}

	const pageSize = 500;
	let page = 1;

	const issues: SonarIssue[] = [];

	while (true) {
		const url = new URL('/api/issues/search', SONAR_URL);

		url.searchParams.set('componentKeys', PROJECT_KEY);
		url.searchParams.set('issueStatuses', 'OPEN,CONFIRMED');
		if (isMainBranch) {
			url.searchParams.set('branch', 'main');
		} else {
			url.searchParams.set('pullRequest', target);
			url.searchParams.set('inNewCodePeriod', 'true');
		}
		url.searchParams.set('ps', String(pageSize));
		url.searchParams.set('p', String(page));

		const response = await fetch(url);

		if (!response.ok) {
			throw new Error(`Sonar request failed: ${response.status} ${response.statusText}`);
		}

		const result = (await response.json()) as SonarIssueResponse;

		issues.push(...result.issues);

		if (issues.length >= result.paging.total) {
			break;
		}

		page++;
	}

	const findings = issues.map((issue) => ({
		key: issue.key,
		rule: issue.rule,
		severity: issue.severity,
		file: issue.component.replace(`${PROJECT_KEY}:`, ''),
		line: issue.line,
		message: issue.message,
		type: issue.type
	}));

	const outputDirectory = resolve(process.cwd(), 'tmp/sonar');
	const label = isMainBranch ? 'main' : `PR #${target}`;
	const outputFile = resolve(outputDirectory, isMainBranch ? 'sonar-main.json' : `sonar-pr-${target}.json`);

	await mkdir(outputDirectory, {
		recursive: true
	});

	await writeFile(outputFile, JSON.stringify(findings, null, 2), 'utf8');

	if (findings.length === 0) {
		console.log(`No open Sonar findings for ${label}.`);
	} else {
		console.log(`Downloaded ${findings.length} Sonar finding(s) for ${label}.`);
	}

	console.log(`Written to ${outputFile}`);
}

if (isMain(import.meta.url))
	downloadFindings().catch((error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	});
