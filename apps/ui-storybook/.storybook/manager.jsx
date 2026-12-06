/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { useEffect, useState } from 'react';
import { addons, types } from 'storybook/manager-api';

const endpoint = '/__ui-visual-tests';

function VisualTests() {
	const [report, setReport] = useState(null);
	const [status, setStatus] = useState('');
	const [running, setRunning] = useState(false);

	useEffect(() => {
		fetch(`${endpoint}/report/`, { method: 'HEAD' })
			.then((response) => {
				if (response.ok && response.headers.get('x-ui-visual-report') === '1') {
					setReport(`${endpoint}/report/?run=${Date.now()}`);
				}
			})
			.catch(() => {
				/* empty */
			});
	}, []);

	async function runTests() {
		setRunning(true);
		setStatus('Running screenshots and ARIA snapshots…');
		try {
			const response = await fetch(endpoint, { method: 'POST' });
			const result = await response.json();
			setStatus(result.message);
			if (result.report) {
				setReport(`${endpoint}/report/?run=${Date.now()}`);
			}
		} catch {
			setStatus('Open the Storybook development server to run visual tests.');
		} finally {
			setRunning(false);
		}
	}

	return (
		<div style={{ padding: 12 }}>
			<button type="button" onClick={runTests} disabled={running}>
				Run visual tests
			</button>
			{status && <p role="status">{status}</p>}
			{report && <iframe title="Playwright visual test report" src={report} style={{ width: '100%', height: 420, border: 0 }} />}
		</div>
	);
}

addons.register('ui-storybook/visual-tests', () => {
	addons.add('ui-storybook/visual-tests/panel', {
		type: types.PANEL,
		title: 'Visual Tests',
		match: ({ storyId }) => /^(actions-button|forms-input)--/.test(storyId ?? ''),
		render: ({ active }) => (active ? <VisualTests /> : null)
	});
});
