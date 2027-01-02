/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { EMPTY, of, Subject, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { DialogRef } from './dialog-ref';
import { DialogAction, DialogCloseReason } from './dialog-result.model';

describe('DialogRef', () => {
	it('should wait for a valid result and complete exactly once', () => {
		const valid = signal(false);
		const cleanup = vi.fn();
		const next = vi.fn();
		const complete = vi.fn();

		const ref = new DialogRef<string>('editor', {}, cleanup);

		ref.closed.subscribe({ next, complete });

		ref.confirm();

		ref.setResultProvider(() => 'red');
		ref.setConfirmGuard(valid);

		ref.confirm();

		expect(ref.isClosed).toBe(false);

		valid.set(true);

		ref.confirm(DialogCloseReason.BUTTON);
		ref.close();

		expect(cleanup).toHaveBeenCalledOnce();
		expect(cleanup).toHaveBeenCalledBefore(next);

		expect(next).toHaveBeenCalledExactlyOnceWith({
			action: DialogAction.CONFIRM,
			reason: DialogCloseReason.BUTTON,
			data: 'red'
		});

		expect(complete).toHaveBeenCalledOnce();
	});

	it('should block other actions while saving and return the submitted value', () => {
		const response = new Subject<boolean>();
		const onConfirm = vi.fn(() => response);
		const callback = vi.fn();

		const additional = [{ id: 'delete', label: 'Delete', callback }];

		const ref = new DialogRef<string>('editor', { onConfirm, additional }, vi.fn(), () => 'red');

		const next = vi.fn();

		ref.confirm();
		ref.confirm();
		ref.cancel();
		ref.executeAction('delete');

		expect(ref.busy()).toBe(true);
		expect(ref.isClosed).toBe(false);
		expect(onConfirm).toHaveBeenCalledExactlyOnceWith('red');
		expect(callback).not.toHaveBeenCalled();

		response.next(true);

		ref.closed.subscribe(next);

		expect(ref.busy()).toBe(false);

		expect(next).toHaveBeenCalledWith(
			expect.objectContaining({
				action: DialogAction.CONFIRM,
				data: 'red'
			})
		);
	});

	it('should release the busy state after a synchronous callback error', () => {
		const onConfirm = (): never => {
			throw new Error('Failed');
		};

		const ref = new DialogRef<void>('error', { onConfirm }, vi.fn(), () => undefined);

		ref.confirm();

		expect(ref.canConfirm).toBe(true);
	});

	it('should ignore recursive close calls during cleanup', () => {
		const cleanup = vi.fn<() => void>();
		const ref = new DialogRef('cancel', {}, cleanup);

		cleanup.mockImplementation(() => ref.close());

		const next = vi.fn();

		ref.closed.subscribe(next);
		ref.cancel(DialogCloseReason.ESCAPE);

		expect(cleanup).toHaveBeenCalledOnce();

		expect(next).toHaveBeenCalledExactlyOnceWith({
			action: DialogAction.CANCEL,
			reason: DialogCloseReason.ESCAPE
		});
	});

	it.each([of(false, true), EMPTY, throwError(() => new Error('Failed'))])(
		'should allow a retry after unsuccessful processing (%#)',
		(response) => {
			const onConfirm = vi.fn().mockReturnValueOnce(response).mockReturnValueOnce(of(true));

			const ref = new DialogRef<void>('retry', { onConfirm }, vi.fn(), () => undefined);

			ref.confirm();

			expect(ref.canConfirm).toBe(true);

			ref.confirm();

			expect(ref.isClosed).toBe(true);
		}
	);

	it('should unsubscribe on forced close even when dismissal is blocked', () => {
		const response = new Subject<boolean>();

		const ref = new DialogRef<void>('pending', { onConfirm: () => response }, vi.fn(), () => undefined);

		const next = vi.fn();

		ref.closed.subscribe(next);
		ref.setDismissGuard(() => false);
		ref.cancel();

		expect(ref.isClosed).toBe(false);

		ref.confirm();

		expect(response.observed).toBe(true);

		ref.close();

		expect(response.observed).toBe(false);

		expect(next).toHaveBeenCalledExactlyOnceWith({
			action: DialogAction.CANCEL,
			reason: DialogCloseReason.PROGRAMMATIC
		});
	});

	it('should pass current data to enabled actions independently of confirmation', () => {
		const disabled = signal(true);
		const callback = vi.fn();

		const additional = [{ id: 'copy', label: 'Copy', callback, disabled }];

		const ref = new DialogRef<string>('copy', { additional }, vi.fn(), () => 'blue');

		ref.setConfirmGuard(() => false);

		ref.executeAction('copy');

		disabled.set(false);

		ref.executeAction('copy');

		expect(callback).toHaveBeenCalledExactlyOnceWith('blue');
		expect(ref.isClosed).toBe(false);
	});

	it('should propagate cleanup errors without emitting a dialog result', () => {
		const error = new Error('Cleanup failed');
		const cleanup = vi.fn(() => {
			throw error;
		});

		const ref = new DialogRef<void>('cleanup-error', {}, cleanup);

		const next = vi.fn();
		const complete = vi.fn();
		const onError = vi.fn();

		ref.closed.subscribe({
			next,
			error: onError,
			complete
		});

		ref.close();
		ref.close();

		expect(cleanup).toHaveBeenCalledOnce();
		expect(onError).toHaveBeenCalledExactlyOnceWith(error);
		expect(next).not.toHaveBeenCalled();
		expect(complete).not.toHaveBeenCalled();
		expect(ref.isClosed).toBe(true);
	});
});
