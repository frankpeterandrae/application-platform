/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { createEnvironmentInjector, EnvironmentInjector, ErrorHandler, type Signal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Scopes } from '@application-platform/shared-angular';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, Subject } from 'rxjs';

import { setupTestingModule } from '../../../../test-setup';
import { i18nTextModules } from '../../../i18n/i18n';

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

	it('removes expired notifications and releases their resources', () => {
		const cleanup = vi.fn();

		service.show('success', 'Temporary message', {}, cleanup);

		vi.advanceTimersByTime(3999);

		expect(service.notifications()).toHaveLength(1);
		expect(cleanup).not.toHaveBeenCalled();

		vi.advanceTimersByTime(1);

		expect(service.notifications()).toHaveLength(0);
		expect(cleanup).toHaveBeenCalledOnce();
		expect(vi.getTimerCount()).toBe(0);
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

	it('rejects invalid durations', () => {
		expect(() => service.info('Invalid', { durationMs: -100 })).toThrow(RangeError);

		expect(service.notifications()).toHaveLength(0);
	});

	it('supports reactive messages and titles', () => {
		const message = signal('English message');
		const title = signal('English title');

		const id = service.success(message, { title });

		const notification = service.notifications()[0];

		expect(notification.id).toBe(id);
		expect(notification.message).toBe(message);
		expect(notification.title).toBe(title);

		message.set('Deutsche Nachricht');
		title.set('Deutscher Titel');

		expect(service.notifications()).toHaveLength(1);
		expect(service.notifications()[0]).toBe(notification);
		expect(message()).toBe('Deutsche Nachricht');
		expect(title()).toBe('Deutscher Titel');
	});

	it('releases notification resources exactly once when dismissed', () => {
		const cleanup = vi.fn();

		const id = service.show('success', 'Message', {}, cleanup);

		expect(cleanup).not.toHaveBeenCalled();

		service.dismiss(id);

		expect(cleanup).toHaveBeenCalledOnce();
		expect(service.notifications()).toHaveLength(0);
		expect(vi.getTimerCount()).toBe(0);

		service.dismiss(id);
		service.clear();

		vi.advanceTimersByTime(10000);

		expect(cleanup).toHaveBeenCalledOnce();
	});

	it('releases temporary, paused and persistent notification resources', () => {
		const temporaryCleanup = vi.fn();
		const pausedCleanup = vi.fn();
		const persistentCleanup = vi.fn();

		service.show('success', 'Temporary', {}, temporaryCleanup);

		const pausedId = service.show('warning', 'Paused', {}, pausedCleanup);

		service.pause(pausedId);

		service.show('info', 'Persistent', { durationMs: null }, persistentCleanup);

		service.clear();

		expect(temporaryCleanup).toHaveBeenCalledOnce();
		expect(pausedCleanup).toHaveBeenCalledOnce();
		expect(persistentCleanup).toHaveBeenCalledOnce();

		expect(service.notifications()).toHaveLength(0);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('releases notification resources when destroyed', () => {
		const cleanup = vi.fn();

		service.show('error', 'Persistent message', {}, cleanup);

		service.ngOnDestroy();

		expect(cleanup).toHaveBeenCalledOnce();
		expect(service.notifications()).toHaveLength(0);
	});

	it('does not take ownership of resources when creation fails', () => {
		const cleanup = vi.fn();

		expect(() => service.show('info', 'Invalid notification', { durationMs: -100 }, cleanup)).toThrow(RangeError);

		service.clear();

		expect(cleanup).not.toHaveBeenCalled();
		expect(service.notifications()).toHaveLength(0);
	});

	describe('translated notifications', () => {
		let translocoService: TranslocoService;

		const texts = i18nTextModules['shared-ui-theme'];
		const translation = {
			key: texts.NotificationContainer.lbl.CloseNotification,
			scope: Scopes.THEME
		};

		beforeEach(() => {
			translocoService = TestBed.inject(TranslocoService);
		});

		afterEach(() => {
			vi.restoreAllMocks();
		});

		it('supports interpolation parameters', () => {
			translocoService.setTranslation(
				{
					'test.message': 'Hello {{name}}'
				},
				'en',
				{ merge: true }
			);

			service.success({
				key: 'test.message',
				params: { name: 'Frank' }
			});

			TestBed.tick();

			const notification = service.notifications()[0];

			expect((notification.message as Signal<string>)()).toBe('Hello Frank');
		});

		it('updates the message and title when the language changes', async () => {
			const id = service.success(translation, {
				title: {
					key: texts.LanguageToggle.lbl.SwitchToEnglish,
					scope: Scopes.THEME
				},
				durationMs: null
			});

			TestBed.tick();

			const notification = service.notifications()[0];

			const message = notification.message as Signal<string>;
			const title = notification.title as Signal<string>;

			expect(message()).toBe('Close notification');
			expect(title()).toBe('Switch to English');

			await firstValueFrom(translocoService.load(`${Scopes.THEME}/de`));

			translocoService.setActiveLang('de');

			TestBed.tick();

			expect(message()).toBe('Benachrichtigung schließen');
			expect(title()).toBe('Zu Englisch wechseln');

			expect(service.notifications()).toHaveLength(1);
			expect(service.notifications()[0]).toBe(notification);
			expect(notification.id).toBe(id);
		});

		it('waits for the translation before starting the timer', () => {
			const source = new Subject<string>();

			vi.spyOn(translocoService, 'selectTranslate').mockReturnValue(source.asObservable());

			const id = service.success(translation);

			TestBed.tick();

			expect(service.notifications()).toHaveLength(0);

			vi.advanceTimersByTime(10000);

			source.next('Translated message');

			TestBed.tick();

			expect(service.notifications()).toHaveLength(1);
			expect(service.notifications()[0].id).toBe(id);

			vi.advanceTimersByTime(3999);

			expect(service.notifications()).toHaveLength(1);

			vi.advanceTimersByTime(1);

			expect(service.notifications()).toHaveLength(0);
			expect(source.observed).toBe(false);

			source.complete();
		});

		it('does not restart the timer when a translation changes', () => {
			const source = new Subject<string>();

			vi.spyOn(translocoService, 'selectTranslate').mockReturnValue(source.asObservable());

			service.success(translation);

			source.next('English message');

			TestBed.tick();

			vi.advanceTimersByTime(2000);

			source.next('Deutsche Nachricht');

			TestBed.tick();

			expect(service.notifications()).toHaveLength(1);

			vi.advanceTimersByTime(1999);

			expect(service.notifications()).toHaveLength(1);

			vi.advanceTimersByTime(1);

			expect(service.notifications()).toHaveLength(0);
			expect(source.observed).toBe(false);

			source.complete();
		});

		it('preserves the previous valid translation while loading', () => {
			const source = new Subject<string>();

			vi.spyOn(translocoService, 'selectTranslate').mockReturnValue(source.asObservable());

			service.error(translation);

			source.next('English message');

			TestBed.tick();

			const message = service.notifications()[0].message as Signal<string>;

			source.next('');

			TestBed.tick();

			expect(message()).toBe('English message');

			source.next(translation.key);

			TestBed.tick();

			expect(message()).toBe('English message');

			source.next('Deutsche Nachricht');

			TestBed.tick();

			expect(message()).toBe('Deutsche Nachricht');

			source.complete();
		});

		it('does not activate a dismissed pending notification', () => {
			const source = new Subject<string>();

			vi.spyOn(translocoService, 'selectTranslate').mockReturnValue(source.asObservable());

			const id = service.success(translation);

			service.dismiss(id);

			source.next('Late translation');

			TestBed.tick();

			expect(service.notifications()).toHaveLength(0);
			expect(source.observed).toBe(false);

			source.complete();
		});

		it('releases pending translations when cleared', () => {
			const source = new Subject<string>();

			vi.spyOn(translocoService, 'selectTranslate').mockReturnValue(source.asObservable());

			service.success(translation);
			service.error(translation);

			expect(source.observed).toBe(true);

			service.clear();

			expect(source.observed).toBe(false);
			expect(service.notifications()).toHaveLength(0);
		});

		it('keeps translations active after the caller is destroyed', async () => {
			const callerInjector = createEnvironmentInjector([], TestBed.inject(EnvironmentInjector));

			const callerService = callerInjector.get(NotificationService);

			const id = callerService.error(translation);

			TestBed.tick();

			callerInjector.destroy();

			await firstValueFrom(translocoService.load(`${Scopes.THEME}/de`));

			translocoService.setActiveLang('de');

			TestBed.tick();

			const notification = service.notifications()[0];

			expect(notification.id).toBe(id);

			expect((notification.message as Signal<string>)()).toBe('Benachrichtigung schließen');
		});

		it('releases unresolved translations after the loading timeout', () => {
			const source = new Subject<string>();

			const errorHandler = TestBed.inject(ErrorHandler);

			const errorSpy = vi.spyOn(errorHandler, 'handleError').mockImplementation(() => undefined);

			vi.spyOn(translocoService, 'selectTranslate').mockReturnValue(source.asObservable());

			service.success(translation);

			vi.advanceTimersByTime(30000);

			expect(service.notifications()).toHaveLength(0);
			expect(source.observed).toBe(false);
			expect(errorSpy).toHaveBeenCalledExactlyOnceWith(
				expect.objectContaining({
					message: expect.stringContaining(translation.key)
				})
			);

			source.complete();
		});
	});
});
