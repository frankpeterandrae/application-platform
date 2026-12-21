/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { StorybookAssetMaterializer } from './asset-materializer.ts';

describe('StorybookAssetMaterializer', () => {
	let workspaceRoot: string;
	let outputRoot: string;

	beforeEach(() => {
		workspaceRoot = mkdtempSync(join(tmpdir(), 'storybook-materializer-test-'));

		outputRoot = join(workspaceRoot, 'output');
	});

	afterEach(() => {
		rmSync(workspaceRoot, {
			recursive: true,
			force: true
		});
	});

	it('copies assets into nested destination directories', () => {
		const source = join(workspaceRoot, 'de.json');

		writeFileSync(source, '{"hello":"Hallo"}');

		const result = StorybookAssetMaterializer.materialize(outputRoot, [
			{
				projectName: 'theme',
				source,
				destination: 'assets/theme/i18n/de.json'
			}
		]);

		expect(result).toBe(outputRoot);

		expect(readFileSync(join(outputRoot, 'assets/theme/i18n/de.json'), 'utf8')).toBe('{"hello":"Hallo"}');
	});

	it('removes stale assets', () => {
		mkdirSync(outputRoot, { recursive: true });

		const staleFile = join(outputRoot, 'old.svg');

		writeFileSync(staleFile, '<svg/>');

		StorybookAssetMaterializer.materialize(outputRoot, []);

		expect(existsSync(staleFile)).toBe(false);
		expect(existsSync(outputRoot)).toBe(true);
	});

	it('copies updated asset contents', () => {
		const source = join(workspaceRoot, 'example.txt');

		const assets = [
			{
				projectName: 'example',
				source,
				destination: 'example.txt'
			}
		];

		writeFileSync(source, 'old');
		StorybookAssetMaterializer.materialize(outputRoot, assets);

		writeFileSync(source, 'new');
		StorybookAssetMaterializer.materialize(outputRoot, assets);

		expect(readFileSync(join(outputRoot, 'example.txt'), 'utf8')).toBe('new');
	});
});
