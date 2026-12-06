import { execFile } from 'node:child_process';
import { createReadStream, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const reportDir = new URL('../../../test-result/apps/ui-storybook/visual-report/', import.meta.url);
const endpoint = '/__ui-visual-tests';

export default function middleware(app) {
	let running = false;

	app.post(endpoint, (request, response) => {
		response.setHeader('content-type', 'application/json');
		const port = request.socket.localPort;
		const previewURL = `http://127.0.0.1:${port}`;
		if (request.headers.origin !== previewURL && request.headers.origin !== `http://localhost:${port}`) {
			response.statusCode = 403;
			response.end(JSON.stringify({ message: 'Open Storybook locally to run visual tests.' }));
			return;
		}
		if (running) {
			response.statusCode = 409;
			response.end(JSON.stringify({ message: 'Visual tests are already running.' }));
			return;
		}

		running = true;
		execFile(
			process.execPath,
			[require.resolve('@playwright/test/cli'), 'test', '--config', 'apps/ui-storybook/playwright.config.mts'],
			{ cwd: workspace, env: { ...process.env, UI_STORYBOOK_TEST_URL: previewURL }, timeout: 120_000 },
			(error, stdout, stderr) => {
				running = false;
				if (error) console.error(stdout, stderr);
				const report = existsSync(new URL('index.html', reportDir));
				response.end(
					JSON.stringify({
						message: error ? 'Visual tests failed. See the report or the Storybook terminal.' : 'All visual tests passed.',
						report
					})
				);
			}
		);
	});

	app.use(`${endpoint}/report`, (request, response, next) => {
		const path = request.url.split('?')[0];
		const file = path === '/' ? 'index.html' : path.slice(1);
		if (file !== 'index.html' && !/^data\/[a-f0-9]+\.png$/.test(file)) {
			next();
			return;
		}
		const url = new URL(file, reportDir);
		if (!existsSync(url)) {
			response.statusCode = 404;
			response.end();
			return;
		}
		response.setHeader('content-type', file === 'index.html' ? 'text/html; charset=utf-8' : 'image/png');
		response.setHeader('x-ui-visual-report', '1');
		response.setHeader('cache-control', 'no-store');
		if (request.method === 'HEAD') response.end();
		else createReadStream(url).pipe(response);
	});
}
