/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { isSignal, signal } from '@angular/core';
import { AsyncSubject, catchError, defer, EMPTY, finalize, Subject, take, takeUntil } from 'rxjs';

import type { DialogActions, DialogButton } from './dialog-action.model';
import { DialogAction, DialogCloseReason, type DialogResult } from './dialog-result.model';

/**
 * Controls the lifecycle, validation and actions of a single dialog.
 */
export class DialogRef<TResult = void> {
	private readonly result = new AsyncSubject<DialogResult<TResult>>();
	private readonly stop = new Subject<void>();

	private readonly pending = signal(false);
	private readonly finished = signal(false);

	private readonly provider = signal<(() => TResult) | undefined>(undefined);
	private readonly confirmGuard = signal<(() => boolean) | undefined>(undefined);
	private readonly dismissGuard = signal<(() => boolean) | undefined>(undefined);

	/**
	 * Emits the final dialog result after cleanup.
	 */
	public readonly closed = this.result.asObservable();

	/**
	 * Indicates whether a controlled confirmation is being processed.
	 */
	public readonly busy = this.pending.asReadonly();

	/**
	 * Creates a reference to a dialog instance.
	 *
	 * @param id Unique dialog identifier.
	 * @param actions Configured dialog actions.
	 * @param cleanup Releases the resources owned by the dialog.
	 * @param initialProvider Optional initial result provider.
	 */
	constructor(
		public readonly id: string,
		private readonly actions: DialogActions<TResult>,
		private readonly cleanup: () => void,
		initialProvider?: () => TResult
	) {
		this.provider.set(initialProvider);
	}

	/**
	 * Indicates whether the dialog has been closed.
	 */
	public get isClosed(): boolean {
		return this.finished();
	}

	/**
	 * Determines whether confirmation is currently permitted.
	 */
	public get canConfirm(): boolean {
		return this.available && !!this.provider() && !this.disabled(this.actions.confirm) && (this.confirmGuard()?.() ?? true);
	}

	/**
	 * Determines whether user-initiated dismissal is permitted.
	 */
	public get canDismiss(): boolean {
		return this.available && (this.dismissGuard()?.() ?? true);
	}

	/**
	 * Determines whether the cancel button is currently enabled.
	 */
	public get canCancel(): boolean {
		const cancel = this.actions.cancel;

		return this.canDismiss && (typeof cancel !== 'object' || !this.disabled(cancel));
	}

	/**
	 * Determines whether an additional action is currently available.
	 *
	 * @param action Configured dialog action.
	 * @returns Whether the action can be executed.
	 */
	public canExecuteAction(action: DialogButton): boolean {
		return this.available && !!this.provider() && !this.disabled(action);
	}

	private get available(): boolean {
		return !this.isClosed && !this.busy();
	}

	/**
	 * Registers the provider used to obtain the current result data.
	 *
	 * @param provider Returns the current dialog result.
	 */
	public setResultProvider(provider: () => TResult): void {
		this.provider.set(provider);
	}

	/**
	 * Registers a condition for confirming the dialog.
	 *
	 * @param guard Returns whether confirmation is permitted.
	 */
	public setConfirmGuard(guard: () => boolean): void {
		this.confirmGuard.set(guard);
	}

	/**
	 * Registers a condition for dismissing the dialog.
	 *
	 * @param guard Returns whether dismissal is permitted.
	 */
	public setDismissGuard(guard: () => boolean): void {
		this.dismissGuard.set(guard);
	}

	/**
	 * Validates and confirms the dialog.
	 *
	 * @param reason Trigger of the confirmation.
	 */
	public confirm(reason: DialogCloseReason.BUTTON | DialogCloseReason.PROGRAMMATIC = DialogCloseReason.PROGRAMMATIC): void {
		const provider = this.provider();

		if (!provider || !this.canConfirm) {
			return;
		}

		const data = provider();
		const onConfirm = this.actions.onConfirm;

		const result: DialogResult<TResult> = {
			action: DialogAction.CONFIRM,
			reason,
			data
		};

		if (!onConfirm) {
			this.finish(result);
			return;
		}

		this.pending.set(true);

		defer(() => onConfirm(data))
			.pipe(
				take(1),
				takeUntil(this.stop),
				catchError(() => EMPTY),
				finalize(() => this.pending.set(false))
			)
			.subscribe((success) => {
				if (success) {
					this.finish(result);
				}
			});
	}

	/**
	 * Executes an enabled custom action without closing the dialog.
	 *
	 * @param id Identifier of the configured action.
	 */
	public executeAction(id: string): void {
		const action = this.actions.additional?.find((item) => item.id === id);
		const provider = this.provider();

		if (action && provider && this.canExecuteAction(action)) {
			action.callback(provider());
		}
	}

	/**
	 * Cancels the dialog when dismissal is permitted.
	 *
	 * @param reason Trigger of the cancellation.
	 */
	public cancel(reason: DialogCloseReason = DialogCloseReason.PROGRAMMATIC): void {
		if (this.canDismiss) {
			this.finish({
				action: DialogAction.CANCEL,
				reason
			});
		}
	}

	/**
	 * Forces the dialog to close independently of its current state.
	 */
	public close(): void {
		this.finish({
			action: DialogAction.CANCEL,
			reason: DialogCloseReason.PROGRAMMATIC
		});
	}

	private disabled(button?: DialogButton): boolean {
		const disabled = button?.disabled;

		return isSignal(disabled) ? disabled() : disabled === true;
	}

	private finish(result: DialogResult<TResult>): void {
		if (this.isClosed) {
			return;
		}

		this.finished.set(true);
		this.pending.set(false);

		this.stop.next();
		this.stop.complete();

		this.provider.set(undefined);
		this.confirmGuard.set(undefined);
		this.dismissGuard.set(undefined);

		try {
			this.cleanup();
		} catch (error) {
			this.result.error(error);
			return;
		}

		this.result.next(result);
		this.result.complete();
	}
}
