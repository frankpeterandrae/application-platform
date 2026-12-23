import { existsSync } from 'node:fs';

import { expect, it, vi } from 'vitest';

import { workspace } from '../test-setup';

import { downloadFindings } from './get-pr-findings';

it('requests all pages of open PR issues and strips the Sonar project prefix', async () => {
	const { read } = workspace();
	process.argv = [process.execPath, 'sonar', '141'];
	const fetchPage = vi.fn(async (url: URL) => {
		const page = url.searchParams.get('p');
		expect(url.searchParams.get('pullRequest')).toBe('141');
		expect(url.searchParams.get('issueStatuses')).toBe('OPEN,CONFIRMED');
		expect(url.searchParams.get('inNewCodePeriod')).toBe('true');
		return Response.json({
			issues: [{ key: page, component: 'frankpeterandrae_angular-apps:tools/test.ts', line: 3 }],
			paging: { total: 2 }
		});
	});
	vi.stubGlobal('fetch', fetchPage);
	await downloadFindings();
	expect(fetchPage).toHaveBeenCalledTimes(2);
	expect(JSON.parse(read('tmp/sonar/sonar-pr-141.json'))).toEqual([
		{ key: '1', file: 'tools/test.ts', line: 3 },
		{ key: '2', file: 'tools/test.ts', line: 3 }
	]);
});

it('rejects missing PR numbers and HTTP errors without writing a report', async () => {
	workspace();
	process.argv = [process.execPath, 'sonar'];
	vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
	await expect(downloadFindings()).rejects.toThrow('Missing pull request');
	process.argv[2] = '1/../../outside';
	await expect(downloadFindings()).rejects.toThrow('Invalid pull request');
	process.argv[2] = '141';
	await expect(downloadFindings()).rejects.toThrow('403');
	expect(existsSync('tmp/sonar')).toBe(false);
});
