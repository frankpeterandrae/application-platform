/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, effect, inject, Injector, input, OnInit, type Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Scopes } from '@application-platform/shared-angular';
import type { Paint, PaintNfcTag } from '@application-platform/shared-paint';
import {
	ButtonColorDefinition,
	ButtonComponent,
	DialogAction,
	DialogHubService,
	type DialogRef,
	DialogType,
	IconDefinition,
	NotificationService
} from '@application-platform/shared-ui-theme';
import { NfcLearningService, NfcTagApiService, NfcTagService } from '@application-platform/stream-suite-data-access';
import type { NfcLearningTagDetection } from '@application-platform/stream-suite-protocol';
import { provideTranslocoScope, translateSignal } from '@jsverse/transloco';
import { catchError, EMPTY, finalize, type Observable, of, throwError } from 'rxjs';

import { i18nTextModules } from '../../i18n/i18n';

const labels = i18nTextModules['stream-suite-dashboard'].NfcTagEditor.lbl;

const messages = i18nTextModules['stream-suite-dashboard'].NfcTagEditor.msg;

/**
 * Manages NFC associations for the paint currently
 * opened in the paint editor dialog.
 */
@Component({
	selector: 'stream-dashboard-nfc-tag-editor',
	imports: [ButtonComponent],
	providers: [provideTranslocoScope(Scopes.STREAM_DASHBOARD)],
	templateUrl: './nfc-tag-editor.component.html'
})
export class NfcTagEditorComponent implements OnInit {
	public readonly paint = input.required<Paint>();

	public readonly paints = input.required<readonly Paint[]>();

	public readonly disabled = input(false);

	private readonly destroyRef = inject(DestroyRef);

	private readonly learningService = inject(NfcLearningService);

	private readonly nfcTagService = inject(NfcTagService);

	private readonly nfcTagApiService = inject(NfcTagApiService);

	private readonly dialogHub = inject(DialogHubService);

	private readonly notificationService = inject(NotificationService);

	protected readonly ButtonColorDefinition = ButtonColorDefinition;

	protected readonly IconDefinition = IconDefinition;

	protected readonly titleLabel = translateSignal(labels.Title);

	protected readonly activeLabel = translateSignal(labels.Active);

	protected readonly inactiveLabel = translateSignal(labels.Inactive);

	protected readonly occupiedLabel = translateSignal(labels.Occupied);

	protected readonly removeLabel = translateSignal(labels.Remove);

	protected readonly cancelLabel = translateSignal(labels.Cancel);

	protected readonly confirmLabel = translateSignal(labels.Confirm);

	protected readonly emptyLabel = translateSignal(messages.Empty);

	protected readonly scanHintLabel = translateSignal(messages.ScanHint);

	protected readonly persistenceHintLabel = translateSignal(messages.PersistenceHint);

	protected readonly unavailableLabel = translateSignal(messages.Unavailable);

	private readonly lookingUp = signal(false);

	private readonly saving = signal(false);

	private readonly confirming = signal(false);

	private readonly injector = inject(Injector);

	private readonly reassignTitleLabel = translateSignal(labels.ReassignTitle);

	private readonly removeTitleLabel = translateSignal(labels.RemoveTitle);

	public readonly busy = computed(() => this.lookingUp() || this.saving() || this.confirming());

	protected readonly active = computed(() => this.learningService.active() && this.learningService.paintId() === this.paint().id);

	protected readonly occupied = this.learningService.occupied;

	protected readonly available = this.nfcTagService.available;

	protected readonly tags = computed(() => this.nfcTagService.findByPaintId(this.paint().id));

	private confirmationDialog: DialogRef | undefined;

	private startRequested = false;

	private destroyed = false;

	/**
	 * Subscribes to NFC events and requests learning once the initial WebSocket state is synchronized.
	 */
	public ngOnInit(): void {
		this.learningService.tagDetected$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((detection) => {
			this.handleDetection(detection);
		});

		this.learningService.error$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
			this.notificationService.warning({
				key: messages.LearningFailed,
				scope: Scopes.STREAM_DASHBOARD
			});
		});

		this.destroyRef.onDestroy(() => {
			this.destroyed = true;

			this.confirmationDialog?.close();

			if (this.startRequested) {
				this.learningService.stop();
			}
		});

		effect(
			() => {
				if (this.startRequested || !this.learningService.ready()) {
					return;
				}

				this.startRequested = this.learningService.start(this.paint().id);
			},
			{ injector: this.injector }
		);
	}

	protected removeTag(tag: PaintNfcTag): void {
		if (this.busy() || this.disabled() || !this.available()) {
			return;
		}

		this.openConfirmation(this.removeTitleLabel, messages.RemoveConfirmation, { uid: tag.uid }, () => {
			this.executeMutation(this.nfcTagService.deleteTag(tag.uid, tag.paintId), messages.Removed);
		});
	}

	private handleDetection(detection: NfcLearningTagDetection): void {
		if (!this.canProcessDetection(detection)) {
			return;
		}

		this.lookingUp.set(true);

		// Read the current association from the backend
		// instead of relying exclusively on cached data.
		this.nfcTagApiService
			.getTag(detection.uid)
			.pipe(
				catchError((error: unknown) => {
					if (error instanceof HttpErrorResponse && error.status === 404) {
						return of(undefined);
					}

					return throwError(() => error);
				}),
				takeUntilDestroyed(this.destroyRef),
				finalize(() => {
					this.lookingUp.set(false);
				})
			)
			.subscribe({
				next: (tag) => {
					this.lookingUp.set(false);

					if (!this.canProcessDetection(detection)) {
						return;
					}

					this.processAssociation(detection, tag);
				},
				error: () => {
					this.notificationService.error({
						key: messages.OperationFailed,
						scope: Scopes.STREAM_DASHBOARD
					});
				}
			});
	}

	private processAssociation(detection: NfcLearningTagDetection, tag: PaintNfcTag | undefined): void {
		if (!tag) {
			this.executeMutation(
				this.nfcTagService.createTag({
					uid: detection.uid,
					paintId: detection.paintId
				}),
				messages.Assigned
			);

			return;
		}

		if (tag.paintId === detection.paintId) {
			this.notificationService.info({
				key: messages.AlreadyAssigned,
				scope: Scopes.STREAM_DASHBOARD
			});

			return;
		}

		this.confirmReassignment(detection, tag);
	}

	private confirmReassignment(detection: NfcLearningTagDetection, tag: PaintNfcTag): void {
		const previousPaint = this.paints().find((paint) => paint.id === tag.paintId);

		this.openConfirmation(
			this.reassignTitleLabel,
			messages.ReassignConfirmation,
			{
				uid: tag.uid,
				previousName: previousPaint?.name ?? tag.paintId,
				nextName: this.paint().name
			},
			() => {
				if (!this.learningService.isCurrentDetection(detection)) {
					return;
				}

				this.executeMutation(
					this.nfcTagService.updateTag(tag.uid, {
						paintId: detection.paintId,
						expectedPaintId: tag.paintId
					}),
					messages.Reassigned
				);
			}
		);
	}

	private canProcessDetection(detection: NfcLearningTagDetection): boolean {
		return (
			!this.destroyed &&
			!this.disabled() &&
			!this.busy() &&
			detection.paintId === this.paint().id &&
			this.learningService.isCurrentDetection(detection)
		);
	}

	private openConfirmation(title: Signal<string>, messageKey: string, params: Record<string, string>, onConfirm: () => void): void {
		if (this.confirming() || this.destroyed) {
			return;
		}

		const injector = Injector.create({
			parent: this.injector,
			providers: []
		});

		this.confirming.set(true);

		try {
			const ref = this.dialogHub.open({
				type: DialogType.CONFIRM,
				title,
				content: translateSignal(messageKey, params, undefined, injector),
				actions: {
					confirm: {
						label: this.confirmLabel
					},
					cancel: {
						label: this.cancelLabel
					}
				}
			});

			this.confirmationDialog = ref;

			ref.closed
				.pipe(
					takeUntilDestroyed(this.destroyRef),
					finalize(() => {
						this.confirmationDialog = undefined;
						this.confirming.set(false);
						injector.destroy();
					})
				)
				.subscribe((result) => {
					if (result.action === DialogAction.CONFIRM && !this.destroyed && !this.disabled()) {
						onConfirm();
					}
				});
		} catch (error) {
			this.confirming.set(false);
			injector.destroy();
			throw error;
		}
	}

	/**
	 * Executes an NFC tag mutation and displays a notification
	 * when the operation completes.
	 *
	 * @param request - NFC tag mutation request.
	 * @param successMessageKey - Translation key for the success message.
	 */
	private executeMutation<T>(request: Observable<T>, successMessageKey: string): void {
		if (this.saving() || this.destroyed) {
			return;
		}

		this.saving.set(true);

		request
			.pipe(
				takeUntilDestroyed(this.destroyRef),
				catchError(() => {
					this.notificationService.error({
						key: messages.OperationFailed,
						scope: Scopes.STREAM_DASHBOARD
					});

					this.nfcTagService.refresh();

					return EMPTY;
				}),
				finalize(() => {
					this.saving.set(false);
				})
			)
			.subscribe({
				next: () => {
					this.notificationService.success({
						key: successMessageKey,
						scope: Scopes.STREAM_DASHBOARD
					});
				}
			});
	}
}
