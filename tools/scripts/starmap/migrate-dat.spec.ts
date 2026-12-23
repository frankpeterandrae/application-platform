import { linkSync, symlinkSync } from 'node:fs';
import { dirname } from 'node:path';

import { expect, it } from 'vitest';

import { workspace } from '../test-setup';

const sol = `Name: Sol
Coordinates: (-1, 0, 3)
Number of Stars: 1
Spectral Types: G2`;

it('converts systems, planets, jump links and closed nebula outlines', async () => {
	const { put, read, run } = workspace();
	put(
		'New Map.dat',
		[
			'Map Minimum: 0',
			'',
			sol,
			sol.replace('Sol', 'Vega'),
			'Faction: "Sol" "Alliance"',
			'Planet: "Sol" "Earth" "terran" "M"',
			'Link: "Sol" "Vega" "caution"',
			'Nebula: Arc',
			'Style: outline',
			'Color: #123456',
			'Opacity: 0.6',
			'Points: (1,2) (3,4) (-5,6)'
		].join('\r\n')
	);
	await run(() => import('./migrate-dat'), 'New Map.dat');
	const file = JSON.parse(read('New Map.json'));
	expect(file).toMatchObject({
		version: 1,
		map: { id: 'new-map', name: 'New Map', jumpLinks: [{ startSystemId: 'S001', endSystemId: 'S002', status: 'caution' }] }
	});
	expect(file.map.systems[0]).toMatchObject({
		position: { x: -1, y: 0, z: 3 },
		faction: 'Alliance',
		stars: [{ spectralType: 'G2' }],
		planets: [{ name: 'Earth', type: 'terran', classification: 'M' }]
	});
	expect(file.map.nebulae[0]).toMatchObject({
		opacity: 0.6,
		style: 'outline',
		connections: [
			{ from: 'N001-P001', to: 'N001-P002' },
			{ from: 'N001-P002', to: 'N001-P003' },
			{ from: 'N001-P003', to: 'N001-P001' }
		]
	});
});

it.each([
	[sol, 'Duplicate system'],
	['Link: "Sol" "Missing" "normal"', 'Unknown system'],
	['Planet: "Sol" "Earth" "bad" "M"', 'Unknown planet type'],
	['Faction: "Sol"', 'Invalid Faction'],
	['Name: Vega', 'Expected "Coordinates:"'],
	['Unknown', 'Unknown legacy line'],
	[sol.replace('Stars: 1', 'Stars: 2'), 'declares 2 stars'],
	[sol.replace('(-1, 0, 3)', '?'), 'Invalid coordinate']
])('rejects invalid input without overwriting existing output (%s)', async (line, message) => {
	const { put, read, run } = workspace();
	put('map.dat', sol + '\n' + line);
	put('out.json', 'original');
	await expect(run(() => import('./migrate-dat'), 'map.dat', 'out.json')).rejects.toThrow(message);
	expect(read('out.json')).toBe('original');
});

it.each([
	['../map.dat', 'out.json'],
	['map.dat', '../out.json'],
	['map.dat', 'map.dat']
])('rejects unsafe migration paths %s to %s', async (input, output) => {
	const { put, run } = workspace();
	put('map.dat', sol);
	await expect(run(() => import('./migrate-dat'), input, output)).rejects.toThrow('working directory');
});

it('allows nested map paths but rejects a directory link outside the workspace', async () => {
	const { directory, put, read, run } = workspace();
	put('maps/Sol.dat', sol);
	await run(() => import('./migrate-dat'), 'maps/Sol.dat');
	expect(JSON.parse(read('maps/Sol.json')).map.systems[0].name).toBe('Sol');
	symlinkSync(dirname(directory), 'outside', 'junction');
	await expect(run(() => import('./migrate-dat'), 'outside/Sol.dat')).rejects.toThrow('working directory');
	await expect(run(() => import('./migrate-dat'), 'maps/Sol.dat', 'outside/Sol.json')).rejects.toThrow('working directory');
});

it('updates an existing output but refuses to overwrite a hard link', async () => {
	const { put, read, run } = workspace();
	put('Sol.dat', sol);
	put('Sol.json', 'old');
	await run(() => import('./migrate-dat'), 'Sol.dat');
	expect(JSON.parse(read('Sol.json')).map.systems[0].name).toBe('Sol');
	put('original.json', 'preserved');
	linkSync('original.json', 'linked.json');
	await expect(run(() => import('./migrate-dat'), 'Sol.dat', 'linked.json')).rejects.toThrow('hard links');
	expect(read('original.json')).toBe('preserved');
});
