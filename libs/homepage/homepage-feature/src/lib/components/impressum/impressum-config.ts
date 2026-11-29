/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

export const IMPRESSUM_CONFIG_URL = '/impressum.json';

export interface ImpressumConfig {
	name: string;
	address: string[];
	email: string;
	additionalInformation?: string[];
}

/** Validates the runtime Impressum configuration. */
export class ImpressumConfigValidator {
	/** Validates the public configuration without including its contents in errors. */
	public static isValid(value: unknown): value is ImpressumConfig {
		if (typeof value !== 'object' || value === null) {
			return false;
		}

		const { name, address, email, additionalInformation } = value as Partial<Record<keyof ImpressumConfig, unknown>>;
		return (
			ImpressumConfigValidator.isText(name) &&
			ImpressumConfigValidator.isTextList(address) &&
			address.length > 0 &&
			ImpressumConfigValidator.isEmail(email) &&
			(additionalInformation === undefined || ImpressumConfigValidator.isTextList(additionalInformation))
		);
	}

	/** Accepts nonempty plain text and rejects the bracketed example placeholders. */
	private static isText(value: unknown): value is string {
		return typeof value === 'string' && value.trim().length > 0 && !value.includes('<') && !value.includes('>');
	}

	/** Checks the lines of an address or the paragraphs of additional information. */
	private static isTextList(value: unknown): value is string[] {
		return Array.isArray(value) && value.every(ImpressumConfigValidator.isText);
	}

	/** Checks that the address can be used as a plain mailto recipient. */
	private static isEmail(value: unknown): value is string {
		if (!ImpressumConfigValidator.isText(value) || /[\s?#&]/.test(value)) {
			return false;
		}

		const at = value.indexOf('@');
		const lastDot = value.lastIndexOf('.');
		return at > 0 && at === value.lastIndexOf('@') && lastDot > at + 1 && lastDot < value.length - 1;
	}
}
