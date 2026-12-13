/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TestBed } from '@angular/core/testing';

import { setupTestingModule } from '../../../../test-setup';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
	let service: NotificationService;

	beforeEach(async () => {
		await setupTestingModule({});

		vi.useFakeTimers();

		service = TestBed.inject(NotificationService);
	});

	afterEach(() => {
		service.clear();
		vi.useRealTimers();
	});

	it('creates notifications with unique IDs', () => {
		const first = service.success('First');
		const second = service.info('Second');

		expect(first).not.toBe(second);
		expect(service.notifications()).toHaveLength(2);
	});

	it('uses the correct defaults', () => {
		service.success('Success');
		service.info('Info');
		service.warning('Warning');
		service.error('Error');

		expect(service.notifications().map((item) => item.durationMs)).toEqual([4000, 4000, 8000, null]);
	});

	it('removes temporary notifications after expiration', () => {
		service.success('Saved');

		vi.advanceTimersByTime(4000);

		expect(service.notifications()).toHaveLength(0);
	});

	it('keeps persistent notifications', () => {
		service.error('Failed');

		vi.advanceTimersByTime(60000);

		expect(service.notifications()).toHaveLength(1);
	});

	it('removes only the selected notification', () => {
		const first = service.success('First');
		const second = service.success('Second');

		service.dismiss(first);

		expect(service.notifications()).toHaveLength(1);
		expect(service.notifications()[0].id).toBe(second);
	});

	it('supports custom durations and positions', () => {
		service.info('Custom', {
			durationMs: 1500,
			position: 'bottom-left',
			title: 'Title'
		});

		const notification = service.notifications()[0];

		expect(notification.position).toBe('bottom-left');
		expect(notification.title).toBe('Title');

		vi.advanceTimersByTime(1500);

		expect(service.notifications()).toHaveLength(0);
	});

	it('pauses and resumes expiration', () => {
		const id = service.info('Hover');

		vi.advanceTimersByTime(1500);

		service.pause(id);

		vi.advanceTimersByTime(10000);

		expect(service.notifications()).toHaveLength(1);

		service.resume(id);

		vi.advanceTimersByTime(2499);

		expect(service.notifications()).toHaveLength(1);

		vi.advanceTimersByTime(1);

		expect(service.notifications()).toHaveLength(0);
	});

	it('does not resume an already running timer twice', () => {
		const id = service.info('Running');

		service.resume(id);

		vi.advanceTimersByTime(4000);

		expect(service.notifications()).toHaveLength(0);
	});

	it('clears all notifications and their timers', () => {
		service.success('First');
		service.warning('Second');

		service.clear();

		expect(service.notifications()).toHaveLength(0);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('rejects invalid durations', () => {
		expect(() => service.info('Invalid', { durationMs: -100 })).toThrow(RangeError);

		expect(service.notifications()).toHaveLength(0);
	});
});
