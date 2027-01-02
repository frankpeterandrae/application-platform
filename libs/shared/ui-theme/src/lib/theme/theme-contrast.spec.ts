/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { fileURLToPath } from 'node:url';

import { compile } from 'sass';

const themes = ['homepage-theme', 'z21-theme', 'stream-suite', 'starmap-theme'];
const accentTokens = ['primary', 'info', 'success', 'warning', 'danger'];

function rgb(value: string): number[] {
	if (value.startsWith('rgb(')) {
		return [...value.matchAll(/([\d.]+)%/g)].map(([, channel]) => Number(channel) / 100);
	}

	const hex = value.length === 4 ? value.slice(1).replace(/./g, (digit) => digit.repeat(2)) : value.slice(1);
	return [...hex.matchAll(/../g)].map(([channel]) => Number.parseInt(channel, 16) / 255);
}

function mix(base: number[], tint: number[], amount: number): number[] {
	return base.map((channel, index) => channel * (1 - amount) + tint[index] * amount);
}

function luminance(color: number[]): number {
	const [red, green, blue] = color.map((channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4));
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: number[], second: number[]): number {
	const left = luminance(first) + 0.05;
	const right = luminance(second) + 0.05;
	return Math.max(left, right) / Math.min(left, right);
}

describe.each(themes)('%s', (theme) => {
	it('provides contrasting text, controls and interaction states in both modes', () => {
		const css = compile(fileURLToPath(new URL('./themes/' + theme + '.scss', import.meta.url))).css;
		const modes = [...css.matchAll(/:root\[data-theme-mode=(?:light|dark)\]\s*\{([^}]+)\}/g)].map(([, declarations]) => declarations);
		expect(modes).toHaveLength(2);
		expect(modes[0]).toContain('color-scheme: light');
		expect(modes[1]).toContain('color-scheme: dark');

		for (const mode of modes) {
			const tokens = new Map(
				[...mode.matchAll(/--fpa-([\w-]+): (#[a-f0-9]+|rgb\([^)]+\));/g)].map(([, key, value]) => [key, rgb(value)])
			);
			const token = (name: string) => {
				const value = tokens.get(name);
				if (!value) {
					throw new Error('Missing theme token ' + name);
				}

				return value;
			};
			const text = token('text');
			const surface = token('surface');
			const backgrounds = [token('background'), surface, token('raised'), mix(surface, text, 0.1), mix(surface, text, 0.16)];

			for (const background of backgrounds) {
				expect(contrast(text, background), 'body text').toBeGreaterThanOrEqual(4.5);
				expect(contrast(token('accent-text'), background), 'accent text and focus').toBeGreaterThanOrEqual(4.5);
				expect(contrast(token('border'), background), 'control border').toBeGreaterThanOrEqual(3);
			}

			for (const accent of accentTokens) {
				const isWarning = accent === 'warning';
				const foreground = token(isWarning ? 'on-warning' : 'on-accent');
				const stateMix = token(isWarning ? 'warning-state-mix' : 'state-mix');

				for (const amount of [0, 0.08, 0.16]) {
					const fill = mix(token(accent), stateMix, amount);

					expect(contrast(fill, foreground), `${accent} button text at ${amount * 100}% state mix`).toBeGreaterThanOrEqual(4.5);
				}
			}
		}
	});
});
