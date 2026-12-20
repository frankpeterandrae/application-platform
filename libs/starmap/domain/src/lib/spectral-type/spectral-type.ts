/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

interface SpectralThreshold {
	readonly max: number;
	readonly subtype: number;
}

const MAIN_SEQUENCE_THRESHOLDS: readonly SpectralThreshold[] = [
	{ max: 8, subtype: 0 },
	{ max: 17, subtype: 1 },
	{ max: 26, subtype: 2 },
	{ max: 35, subtype: 3 },
	{ max: 45, subtype: 4 },
	{ max: 55, subtype: 5 },
	{ max: 66, subtype: 6 },
	{ max: 77, subtype: 7 },
	{ max: 88, subtype: 8 }
];

const B_SEQUENCE_THRESHOLDS: readonly SpectralThreshold[] = [
	{ max: 4, subtype: 0 },
	{ max: 10, subtype: 1 },
	{ max: 16, subtype: 2 },
	{ max: 21, subtype: 3 },
	{ max: 28, subtype: 4 },
	{ max: 37, subtype: 5 },
	{ max: 48, subtype: 6 },
	{ max: 62, subtype: 7 },
	{ max: 79, subtype: 8 }
];

const O_SEQUENCE_THRESHOLDS: readonly SpectralThreshold[] = [
	{ max: 12, subtype: 5 },
	{ max: 26, subtype: 6 },
	{ max: 42, subtype: 7 },
	{ max: 60, subtype: 8 }
];

const SPECIAL_SPECTRAL_TYPES = ['BD', 'WD', 'NS', 'BH'] as const;

/** Validates and generates stellar spectral types. */
export class SpectralType {
	/**
	 * Checks if the given value is a valid spectral type.
	 * @param value The value to check.
	 * @returns True if the value is a valid spectral type, false otherwise.
	 */
	public static isValid(value: string): boolean {
		if (SPECIAL_SPECTRAL_TYPES.includes(value as (typeof SPECIAL_SPECTRAL_TYPES)[number])) {
			return true;
		}

		return /^(?:O[5-9]|[BAFGKM]\d)(?:I|III)?$/.test(value);
	}

	/** Generates a random spectral type using the configured probability thresholds. */
	public static random(): string {
		const roll = SpectralType.randomInt(1, 100);

		if (roll <= 8) {
			return 'BD';
		}

		if (roll <= 82) {
			return SpectralType.getMSSubType('M');
		}

		if (roll <= 89) {
			return SpectralType.getMSSubType('K');
		}

		if (roll <= 92) {
			return SpectralType.getMSSubType('G');
		}

		if (roll <= 94) {
			return SpectralType.getMSSubType('F');
		}

		if (roll <= 99) {
			return 'WD';
		}

		return SpectralType.getRareSpectralType();
	}

	/**
	 * Determines one of the rare spectral types.
	 * @returns The generated spectral type.
	 */
	private static getRareSpectralType(): string {
		const roll = SpectralType.randomInt(1, 1000);

		if (roll <= 583) {
			return SpectralType.getMSSubType('A');
		}

		if (roll <= 666) {
			return SpectralType.getMSSubType('B');
		}

		if (roll <= 999) {
			return `${SpectralType.getGiantSpectralType()}III`;
		}

		return SpectralType.getVeryRareSpectralType();
	}

	/**
	 * Determines one of the very rare spectral types.
	 * @returns The generated spectral type.
	 */
	private static getVeryRareSpectralType(): string {
		const roll = SpectralType.randomInt(1, 100);

		if (roll <= 9) {
			return SpectralType.getMSSubType('O');
		}

		if (roll <= 99) {
			return `${SpectralType.getGiantSpectralType()}I`;
		}

		return SpectralType.getCompactObjectSpectralType();
	}

	/**
	 * Determines whether a compact object is a black hole or neutron star.
	 * @returns The generated compact object spectral type.
	 */
	private static getCompactObjectSpectralType(): string {
		const roll = SpectralType.randomInt(1, 10);

		if (roll === 10) {
			return 'BH';
		}
		return 'NS';
	}

	/**
	 * Calculates the main-sequence subtype for the given spectral class.
	 * @param spClass The spectral class.
	 * @returns The generated spectral subtype.
	 */
	private static getMSSubType(spClass: string): string {
		const roll = SpectralType.randomInt(1, 100);

		if (['A', 'F', 'G', 'K', 'M'].includes(spClass)) {
			return `${spClass}${SpectralType.getSubtype(roll, MAIN_SEQUENCE_THRESHOLDS, 9)}`;
		}

		if (spClass === 'B') {
			return `${spClass}${SpectralType.getSubtype(roll, B_SEQUENCE_THRESHOLDS, 9)}`;
		}

		if (spClass === 'O') {
			return `${spClass}${SpectralType.getSubtype(roll, O_SEQUENCE_THRESHOLDS, 9)}`;
		}

		return '';
	}

	/**
	 * Resolves a subtype from a threshold table.
	 * @param roll The generated random value.
	 * @param thresholds The subtype thresholds.
	 * @param fallback The subtype used if no threshold matches.
	 * @returns The corresponding subtype.
	 */
	private static getSubtype(roll: number, thresholds: readonly SpectralThreshold[], fallback: number): number {
		return thresholds.find((threshold) => roll <= threshold.max)?.subtype ?? fallback;
	}

	/** Generates the base spectral type for a giant or supergiant star. */
	private static getGiantSpectralType(): string {
		const roll = SpectralType.randomInt(1, 100);

		if (roll < 83) {
			return `M${SpectralType.randomInt(0, 9)}`;
		}

		if (roll < 90) {
			return `K${SpectralType.randomInt(0, 9)}`;
		}

		if (roll < 93) {
			return `G${SpectralType.randomInt(0, 9)}`;
		}

		if (roll < 95) {
			return `F${SpectralType.randomInt(0, 9)}`;
		}

		return `K${SpectralType.randomInt(0, 9)}`;
	}

	/**
	 * Generates a random integer between the specified minimum and maximum values (inclusive).
	 * @param min The minimum value (inclusive).
	 * @param max The maximum value (inclusive).
	 * @returns A random integer between min and max.
	 */
	private static randomInt(min: number, max: number): number {
		return Math.floor(Math.random() * (max - min + 1)) + min;
	}
}
