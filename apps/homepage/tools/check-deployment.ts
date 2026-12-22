/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import {
	IMPRESSUM_CONFIG_URL,
	ImpressumConfigValidator
} from '../../../libs/homepage/feature/src/lib/components/impressum/impressum-config';

class HomepageDeploymentCheck {
	private static readonly BASE_URL = 'https://frankpeterandrae.de';
	public static async run(tag?: string): Promise<void> {
		const config = await HomepageDeploymentCheck.getPublicFile(IMPRESSUM_CONFIG_URL);
		const notice: unknown = await config.json().catch(() => null);
		if (!ImpressumConfigValidator.isValid(notice)) {
			throw new Error(`${IMPRESSUM_CONFIG_URL} must contain a valid legal notice configuration`);
		}

		if (tag) {
			const version = tag.replace(/^homepage@/, '');
			const page = await HomepageDeploymentCheck.getPublicFile('/impressum');
			const html = await page.text();
			if (!html.includes('<fpa-root') || !html.includes(`<meta name="homepage-version" content="${version}"`)) {
				throw new Error(`/impressum did not serve the Homepage build for ${tag}`);
			}
		}

		console.log(tag ? `Verified /impressum for ${tag}` : 'Verified the public legal notice configuration');
	}

	private static async getPublicFile(path: string): Promise<Response> {
		const response = await fetch(new URL(path, HomepageDeploymentCheck.BASE_URL), {
			cache: 'no-store',
			signal: AbortSignal.timeout(15_000)
		});

		if (!response.ok) {
			throw new Error(`GET ${path} returned HTTP ${response.status}`);
		}

		return response;
	}
}

HomepageDeploymentCheck.run(process.argv[2]).catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : 'Homepage deployment verification failed');
	process.exitCode = 1;
});
