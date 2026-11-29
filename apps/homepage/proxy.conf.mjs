/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { readFile } from 'node:fs/promises';

const impressumFile = new URL('./impressum.json', import.meta.url);

export default {
	'^/impressum[.]json(?:[?]|$)': {
		async bypass(request, response) {
			response.setHeader('Cache-Control', 'no-store');

			if (request.method !== 'GET' && request.method !== 'HEAD') {
				response.writeHead(405, { Allow: 'GET, HEAD' }).end();
				return request.url;
			}

			try {
				const content = await readFile(impressumFile);
				response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
				response.end(request.method === 'HEAD' ? undefined : content);
			} catch (error) {
				response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
			}

			// A path return keeps Vite from forwarding the completed response.
			return request.url;
		}
	}
};
