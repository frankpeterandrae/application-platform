/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Z21CommandService } from '@application-platform/z21-suite-integration';
import { type Z21Event, Z21EventName } from '@application-platform/z21-suite-shared';

type CvResult = {
	cvAddress: number;
	cvValue: number;
};

type PendingCvOperation = {
	cvAddress: number;
	resolve: (value: CvResult) => void;
	reject: (reason?: Error) => void;
	timeout: NodeJS.Timeout;
};

/**
 * Service for managing CV (Configuration Variable) programming operations.
 * Handles queuing, timeouts, and response processing for CV read/write operations.
 */
export class CvProgrammingService {
	private readonly queue: Array<() => void> = [];
	private inFlight: PendingCvOperation | null = null;

	/**
	 * Creates a new CV programming service.
	 * @param z21 - Z21 command service for sending CV commands
	 * @param timeoutMs - Timeout in milliseconds for CV operations
	 */
	constructor(
		private readonly z21: Z21CommandService,
		private readonly timeoutMs: number
	) {}

	/**
	 * Handles Z21 events related to CV programming.
	 * @param event - Z21 event to process
	 */
	public onEvent(event: Z21Event): void {
		if (!this.inFlight) {
			return;
		}

		if (event.event === Z21EventName.CV_RESULT) {
			if (event.payload.cv !== this.inFlight.cvAddress) {
				// CV address mismatch - ignore this response
				return;
			}

			// CV write succeeds when a matching CV_RESULT for the address is received.
			this.completeSuccess({
				cvAddress: event.payload.cv,
				cvValue: event.payload.value
			});

			return;
		}

		if (event.event === Z21EventName.CV_NACK) {
			if (event.payload.shortCircuit) {
				this.fail(new Error('CV programming short circuit detected'));

				return;
			}

			this.fail(new Error('CV programming NACK received'));
		}

		// Ignore all other event types
	}

	/**
	 * Reads a CV value from the programming track.
	 * @param cvAddress - CV address to read (1-1024)
	 * @returns Promise that resolves with CV address and value
	 */
	public readCv(cvAddress: number): Promise<CvResult> {
		return this.enqueue(cvAddress, () => this.z21.sendCvRead(cvAddress));
	}

	/**
	 * Writes a CV value to the programming track.
	 * @param cvAddress - CV address to write (1-1024)
	 * @param cvValue - CV value to write (0-255)
	 * @returns Promise that resolves when write is complete
	 */
	public writeCv(cvAddress: number, cvValue: number): Promise<void> {
		return this.enqueue(cvAddress, () => this.z21.sendCvWrite(cvAddress, cvValue)).then(() => undefined);
	}

	/**
	 * Enqueues a CV operation.
	 * @param cvAddress - CV address
	 * @param send - Function to send the CV command
	 * @returns Promise that resolves with CV address and value
	 */
	private enqueue(cvAddress: number, send: () => void): Promise<{ cvAddress: number; cvValue: number }> {
		return new Promise((resolve, reject) => {
			const task = (): void => {
				const timeout = setTimeout(() => {
					this.fail(new Error('CV programming operation timed out'));
				}, this.timeoutMs);

				this.inFlight = {
					cvAddress,
					resolve,
					reject,
					timeout
				};

				send();
			};

			this.queue.push(task);
			this.drain();
		});
	}

	/**
	 * Processes the next queued CV operation if none is in flight.
	 */
	private drain(): void {
		if (this.inFlight) {
			return;
		}
		const next = this.queue.shift();
		if (next) {
			next();
		}
	}

	/**
	 * Marks the current CV operation as failed.
	 * @param error - Error that caused the failure
	 */
	private fail(error: Error): void {
		if (!this.inFlight) {
			return;
		}

		clearTimeout(this.inFlight.timeout);
		this.inFlight.reject(error);
		this.inFlight = null;
		this.drain();
	}

	/**
	 * Marks the current CV operation as successful.
	 * @param param - CV address and value result
	 */
	private completeSuccess(param: { cvAddress: number; cvValue: number }): void {
		if (!this.inFlight) {
			return;
		}

		clearTimeout(this.inFlight.timeout);
		this.inFlight.resolve(param);
		this.inFlight = null;
		this.drain();
	}
}
