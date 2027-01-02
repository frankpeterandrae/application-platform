/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpErrorResponse } from '@angular/common/http';
import { isSignal, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Scopes } from '@application-platform/shared-angular';
import type { Paint, PaintNfcTag } from '@application-platform/shared-paint';
import { type DialogConfig, DialogHubService, DialogRef, NotificationService } from '@application-platform/shared-ui-theme';
import { NfcLearningService, NfcTagApiService, NfcTagService } from '@application-platform/stream-suite-data-access';
import type { NfcLearningError, NfcLearningTagDetection } from '@application-platform/stream-suite-protocol';
import { of, Subject, throwError } from 'rxjs';
import { assert, beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../test-setup';
import { i18nTextModules } from '../../i18n/i18n';

import { NfcTagEditorComponent } from './nfc-tag-editor.component';

const paint: Paint = {
	id: 'citadel:21-03',
	brand: 'citadel',
	sku: '21-03',
	name: 'Mephiston Red',
	mainColor: '#991115',
	colorGroups: ['red']
};

const detection: NfcLearningTagDetection = {
	uid: '0431D66DD72A81',
	paintId: paint.id,
	revision: 1
};

const tag: PaintNfcTag = {
	uid: detection.uid,
	paintId: paint.id
};

describe('NfcTagEditorComponent', () => {
	let fixture: ComponentFixture<NfcTagEditorComponent>;

	let detections: Subject<NfcLearningTagDetection>;

	let errors: Subject<NfcLearningError>;

	const messages = i18nTextModules['stream-suite-dashboard'].NfcTagEditor.msg;

	const connected = signal(true);
	const ready = signal(true);
	const active = signal(true);
	const occupied = signal(false);
	const available = signal(true);

	const tags = signal<readonly PaintNfcTag[]>([]);

	const learningService = {
		connected: connected.asReadonly(),
		ready: ready.asReadonly(),
		active: active.asReadonly(),
		occupied: occupied.asReadonly(),
		paintId: () => paint.id,
		start: vi.fn(),
		stop: vi.fn(),
		isCurrentDetection: vi.fn(() => true)
	};

	const nfcTagService = {
		available: available.asReadonly(),
		findByPaintId: () => tags(),
		createTag: vi.fn(),
		updateTag: vi.fn(),
		deleteTag: vi.fn(),
		refresh: vi.fn()
	};

	const nfcTagApiService = {
		getTag: vi.fn()
	};

	const notificationService = {
		success: vi.fn(),
		info: vi.fn(),
		warning: vi.fn(),
		error: vi.fn()
	};

	const dialogHub = {
		open: vi.fn((config: DialogConfig) => {
			const ref = new DialogRef<void>('nfc-confirmation', config.actions ?? {}, vi.fn(), () => undefined);

			vi.spyOn(ref, 'close');

			return ref;
		})
	};

	beforeEach(async () => {
		vi.clearAllMocks();

		connected.set(true);
		ready.set(true);
		learningService.start.mockReturnValue(true);
		active.set(true);
		occupied.set(false);
		available.set(true);
		tags.set([]);

		detections = new Subject();
		errors = new Subject();

		learningService.isCurrentDetection.mockReturnValue(true);

		nfcTagService.createTag.mockReturnValue(of(tag));
		nfcTagService.updateTag.mockReturnValue(of(tag));
		nfcTagService.deleteTag.mockReturnValue(of(undefined));

		nfcTagApiService.getTag.mockReturnValue(
			throwError(
				() =>
					new HttpErrorResponse({
						status: 404
					})
			)
		);

		await setupTestingModule({
			imports: [NfcTagEditorComponent],
			providers: [
				{
					provide: NfcLearningService,
					useValue: {
						...learningService,
						tagDetected$: detections.asObservable(),
						error$: errors.asObservable()
					}
				},
				{
					provide: NfcTagService,
					useValue: nfcTagService
				},
				{
					provide: NfcTagApiService,
					useValue: nfcTagApiService
				},
				{
					provide: NotificationService,
					useValue: notificationService
				},
				{
					provide: DialogHubService,
					useValue: dialogHub
				}
			]
		});

		createEditor();
	});

	function createEditor(): void {
		fixture = TestBed.createComponent(NfcTagEditorComponent);

		fixture.componentRef.setInput('paint', paint);
		fixture.componentRef.setInput('paints', [paint]);

		fixture.detectChanges();
	}

	it('should wait for synchronization and start only once per dialog', () => {
		fixture.destroy();
		vi.clearAllMocks();
		ready.set(false);
		createEditor();
		expect(learningService.start).not.toHaveBeenCalled();

		ready.set(true);
		fixture.detectChanges();
		expect(learningService.start).toHaveBeenCalledExactlyOnceWith(paint.id);

		ready.set(false);
		fixture.detectChanges();
		ready.set(true);
		fixture.detectChanges();
		expect(learningService.start).toHaveBeenCalledOnce();
	});

	it('should cancel a pending start when closed before synchronization', () => {
		fixture.destroy();
		vi.clearAllMocks();
		ready.set(false);
		createEditor();
		fixture.destroy();
		ready.set(true);
		TestBed.tick();

		expect(learningService.start).not.toHaveBeenCalled();
		expect(learningService.stop).not.toHaveBeenCalled();
	});

	it('should activate learning when initialized', () => {
		expect(learningService.start).toHaveBeenCalledExactlyOnceWith(paint.id);
	});

	it('should stop learning when destroyed', () => {
		fixture.destroy();

		expect(learningService.stop).toHaveBeenCalledOnce();
	});

	it('should create an association for an unknown tag', () => {
		detections.next(detection);

		expect(nfcTagService.createTag).toHaveBeenCalledExactlyOnceWith(tag);
	});

	it('should notify after a successful association', () => {
		detections.next(detection);

		expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
			key: messages.Assigned,
			scope: Scopes.STREAM_DASHBOARD
		});
	});

	it('should not create another association for the same paint', () => {
		nfcTagApiService.getTag.mockReturnValue(of(tag));

		detections.next(detection);

		expect(nfcTagService.createTag).not.toHaveBeenCalled();

		expect(notificationService.info).toHaveBeenCalledExactlyOnceWith({
			key: messages.AlreadyAssigned,
			scope: Scopes.STREAM_DASHBOARD
		});
	});

	it('should request confirmation for an assigned tag', () => {
		nfcTagApiService.getTag.mockReturnValue(
			of({
				...tag,
				paintId: 'citadel:21-04'
			})
		);

		detections.next(detection);

		expect(dialogHub.open).toHaveBeenCalledOnce();

		expect(confirmationContent()).toBe(`Soll der NFC-Tag „${tag.uid}“ von „citadel:21-04“ zu „${paint.name}“ umgeordnet werden?`);

		expect(nfcTagService.updateTag).not.toHaveBeenCalled();
	});

	it('should ignore detections from an outdated session', () => {
		learningService.isCurrentDetection.mockReturnValue(false);

		detections.next(detection);

		expect(nfcTagApiService.getTag).not.toHaveBeenCalled();
	});

	it('should ignore detections while the editor is disabled', () => {
		fixture.componentRef.setInput('disabled', true);

		fixture.detectChanges();

		detections.next(detection);

		expect(nfcTagApiService.getTag).not.toHaveBeenCalled();
	});

	it('should ignore subsequent scans during a pending mutation', () => {
		const response = new Subject<PaintNfcTag>();

		nfcTagService.createTag.mockReturnValue(response);

		detections.next(detection);
		detections.next(detection);

		expect(nfcTagService.createTag).toHaveBeenCalledOnce();

		response.next(tag);
		response.complete();
	});

	it('should not treat server errors as unknown tags', () => {
		nfcTagApiService.getTag.mockReturnValue(
			throwError(
				() =>
					new HttpErrorResponse({
						status: 500
					})
			)
		);

		detections.next(detection);

		expect(nfcTagService.createTag).not.toHaveBeenCalled();

		expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
			key: messages.OperationFailed,
			scope: Scopes.STREAM_DASHBOARD
		});
	});

	it('should not process scans after destruction', () => {
		fixture.destroy();

		detections.next(detection);

		expect(nfcTagApiService.getTag).not.toHaveBeenCalled();
	});

	describe('reassigning NFC tags', () => {
		it('should reassign a tag after confirmation', () => {
			openReassignmentDialog();

			acceptConfirmation();

			expect(nfcTagService.updateTag).toHaveBeenCalledExactlyOnceWith(tag.uid, {
				paintId: paint.id,
				expectedPaintId: 'citadel:21-04'
			});

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
				key: messages.Reassigned,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should not reassign a tag when confirmation is declined', () => {
			openReassignmentDialog();

			declineConfirmation();

			expect(nfcTagService.updateTag).not.toHaveBeenCalled();

			expect(notificationService.success).not.toHaveBeenCalled();

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should ignore scans while confirmation is open', () => {
			openReassignmentDialog();

			detections.next(detection);

			expect(nfcTagApiService.getTag).toHaveBeenCalledOnce();

			expect(dialogHub.open).toHaveBeenCalledOnce();
		});

		it('should reject confirmation of an outdated learning session', () => {
			openReassignmentDialog();

			learningService.isCurrentDetection.mockReturnValue(false);

			acceptConfirmation();

			expect(nfcTagService.updateTag).not.toHaveBeenCalled();
		});

		it('should notify and refresh on an association conflict', () => {
			nfcTagService.updateTag.mockReturnValue(
				throwError(
					() =>
						new HttpErrorResponse({
							status: 409
						})
				)
			);

			openReassignmentDialog();

			acceptConfirmation();

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
				key: messages.OperationFailed,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(notificationService.success).not.toHaveBeenCalled();

			expect(nfcTagService.refresh).toHaveBeenCalledOnce();

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should allow another confirmation after declining', () => {
			openReassignmentDialog();

			declineConfirmation();

			openReassignmentDialog();

			expect(dialogHub.open).toHaveBeenCalledTimes(2);

			acceptConfirmation();

			expect(nfcTagService.updateTag).toHaveBeenCalledOnce();
		});
	});

	describe('removing NFC tags', () => {
		it('should require confirmation before removing a tag', () => {
			openRemoveDialog();

			expect(dialogHub.open).toHaveBeenCalledOnce();

			expect(confirmationContent()).toBe(`Soll die Zuordnung des NFC-Tags „${tag.uid}“ wirklich entfernt werden?`);

			expect(nfcTagService.deleteTag).not.toHaveBeenCalled();
		});

		it('should release the busy state when opening a confirmation fails', () => {
			const error = new Error('Failed to open confirmation');

			dialogHub.open.mockImplementationOnce(() => {
				throw error;
			});

			tags.set([tag]);
			fixture.detectChanges();

			expect(() => fixture.componentInstance['removeTag'](tag)).toThrow(error);

			expect(fixture.componentInstance.busy()).toBe(false);
			expect(nfcTagService.deleteTag).not.toHaveBeenCalled();

			openRemoveDialog();

			expect(dialogHub.open).toHaveBeenCalledTimes(2);
			expect(currentConfirmation().isClosed).toBe(false);

			currentConfirmation().cancel();

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should remove a tag after confirmation', () => {
			openRemoveDialog();

			acceptConfirmation();

			expect(nfcTagService.deleteTag).toHaveBeenCalledExactlyOnceWith(tag.uid, tag.paintId);

			expect(notificationService.success).toHaveBeenCalledExactlyOnceWith({
				key: messages.Removed,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should not remove a tag when confirmation is declined', () => {
			openRemoveDialog();

			declineConfirmation();

			expect(nfcTagService.deleteTag).not.toHaveBeenCalled();

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should notify and refresh when removal fails', () => {
			nfcTagService.deleteTag.mockReturnValue(
				throwError(
					() =>
						new HttpErrorResponse({
							status: 409
						})
				)
			);

			openRemoveDialog();

			acceptConfirmation();

			expect(notificationService.error).toHaveBeenCalledExactlyOnceWith({
				key: messages.OperationFailed,
				scope: Scopes.STREAM_DASHBOARD
			});

			expect(notificationService.success).not.toHaveBeenCalled();

			expect(nfcTagService.refresh).toHaveBeenCalledOnce();

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should update the displayed tags reactively', () => {
			const element = fixture.nativeElement as HTMLElement;

			tags.set([tag]);

			fixture.detectChanges();

			expect(element.textContent).toContain(tag.uid);

			tags.set([]);

			fixture.detectChanges();

			expect(element.textContent).not.toContain(tag.uid);
		});
	});

	describe('learning lifecycle', () => {
		it('should close pending confirmations and stop learning when destroyed', () => {
			openReassignmentDialog();

			const dialog = currentConfirmation();

			fixture.destroy();

			expect(dialog.close).toHaveBeenCalledOnce();
			expect(dialog.isClosed).toBe(true);
			expect(learningService.stop).toHaveBeenCalledOnce();

			dialog.confirm();

			expect(nfcTagService.updateTag).not.toHaveBeenCalled();
		});

		it('should ignore subsequent scans during association lookup', () => {
			const response = new Subject<PaintNfcTag>();

			nfcTagApiService.getTag.mockReturnValue(response);

			detections.next(detection);
			detections.next(detection);

			expect(nfcTagApiService.getTag).toHaveBeenCalledOnce();

			expect(fixture.componentInstance.busy()).toBe(true);

			response.next(tag);
			response.complete();

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should ignore a lookup result after learning has ended', () => {
			const response = new Subject<PaintNfcTag>();

			nfcTagApiService.getTag.mockReturnValue(response);

			detections.next(detection);

			learningService.isCurrentDetection.mockReturnValue(false);

			response.next(tag);
			response.complete();

			expect(nfcTagService.createTag).not.toHaveBeenCalled();
			expect(nfcTagService.updateTag).not.toHaveBeenCalled();
			expect(dialogHub.open).not.toHaveBeenCalled();
			expect(notificationService.info).not.toHaveBeenCalled();

			expect(fixture.componentInstance.busy()).toBe(false);
		});

		it('should unsubscribe from pending lookups on destruction', () => {
			const response = new Subject<PaintNfcTag>();

			nfcTagApiService.getTag.mockReturnValue(response);

			detections.next(detection);

			expect(response.observed).toBe(true);

			fixture.destroy();

			expect(response.observed).toBe(false);
		});

		it('should unsubscribe from pending mutations on destruction', () => {
			const response = new Subject<PaintNfcTag>();

			nfcTagService.createTag.mockReturnValue(response);

			detections.next(detection);

			expect(response.observed).toBe(true);

			fixture.destroy();

			expect(response.observed).toBe(false);

			response.next(tag);

			expect(notificationService.success).not.toHaveBeenCalled();
		});

		it('should preserve the learning session when reassignment is declined', () => {
			openReassignmentDialog();

			declineConfirmation();

			expect(nfcTagService.updateTag).not.toHaveBeenCalled();
			expect(notificationService.success).not.toHaveBeenCalled();
			expect(learningService.stop).not.toHaveBeenCalled();
			expect(learningService.start).toHaveBeenCalledOnce();
			expect(fixture.componentInstance.busy()).toBe(false);
		});
	});

	function currentConfirmation(): DialogRef<void> {
		const ref = dialogHub.open.mock.results.at(-1)?.value;

		assert(ref);

		return ref;
	}

	function confirmationContent(): string {
		const content = dialogHub.open.mock.lastCall?.[0].content;

		assert(isSignal(content));

		const value = content();

		assert(typeof value === 'string');

		return value;
	}

	function acceptConfirmation(): void {
		currentConfirmation().confirm();
		fixture.detectChanges();
	}

	function declineConfirmation(): void {
		currentConfirmation().cancel();
		fixture.detectChanges();
	}

	function openReassignmentDialog(): void {
		nfcTagApiService.getTag.mockReturnValue(
			of({
				...tag,
				paintId: 'citadel:21-04'
			})
		);

		detections.next(detection);

		fixture.detectChanges();
	}

	function openRemoveDialog(): void {
		tags.set([tag]);

		fixture.detectChanges();

		const element = fixture.nativeElement as HTMLElement;

		const button = Array.from(element.querySelectorAll('button')).find((item) => item.textContent?.trim() === 'Entfernen');

		assert(button);

		button.click();

		fixture.detectChanges();
	}
});
