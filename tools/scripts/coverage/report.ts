/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { createProjectGraphAsync } from '@nx/devkit';

import { isMain } from '../is-main';

import { createCoverageReport, loadCoverage, writeCoverageReport, writeMergedLcov } from './coverage-utils';

export async function coverageReport(): Promise<void> {
	const projects = process.env['COVERAGE_PROJECTS'];
	let roots: string[] | undefined;
	if (projects) {
		const graph = await createProjectGraphAsync();
		roots = (JSON.parse(projects) as string[]).map((name) => graph.nodes[name].data.root);
	}
	const coverage = await loadCoverage(roots);
	const report = createCoverageReport(coverage);

	const [jsonFile, lcovFile] = await Promise.all([writeCoverageReport(report, 'coverage-report.json'), writeMergedLcov(coverage)]);

	console.log(`Coverage report contains ${report.files.length} file(s).`);
	console.log(`Written to ${jsonFile}`);
	console.log(`Merged LCOV written to ${lcovFile}`);
}

if (isMain(import.meta.url))
	coverageReport().catch((error: unknown) => {
		console.error(error);
		process.exitCode = 1;
	});
