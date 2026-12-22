/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { Z21CommandName, Z21ServerMessageName, type CvResult, type ServerToClient } from '@application-platform/z21-suite-protocol';
import { TranslocoService } from '@jsverse/transloco';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../test-setup';

import { AppComponent } from './app.component';
import { WsClientService } from './ws-client.service';
import { Z21UiStore } from './z21-ui-store.service';

type MessageHandler = (message: ServerToClient) => void;

describe('AppComponent', () => {
	let fixture: ComponentFixture<AppComponent>;
	let store: Z21UiStore;

	let messageHandler: MessageHandler | undefined;

	const send = vi.fn<WsClientService['send']>();
	const request = vi.fn<WsClientService['request']>();
	const unsubscribe = vi.fn<() => void>();

	beforeEach(async () => {
		send.mockReset();
		request.mockReset();
		unsubscribe.mockReset();

		messageHandler = undefined;

		const wsMock = {
			status: vi.fn(() => 'connected'),
			lastMessage: vi.fn(() => ''),
			onMessage: vi.fn((handler: MessageHandler) => {
				messageHandler = handler;

				return unsubscribe;
			}),
			send,
			request
		};

		await setupTestingModule({
			imports: [AppComponent],
			providers: [
				{
					provide: WsClientService,
					useValue: wsMock
				}
			]
		});

		fixture = TestBed.createComponent(AppComponent);
		store = TestBed.inject(Z21UiStore);

		fixture.detectChanges();
	});

	it('renders the application', () => {
		const heading = fixture.nativeElement.querySelector('h1') as HTMLHeadingElement;

		expect(heading.textContent).toContain('Z21 UI');
	});

	it('updates the connection message when the active language changes', () => {
		const connection = fixture.nativeElement.querySelector('p') as HTMLParagraphElement;

		expect(connection.textContent).toContain('Connection: Connected');
		TestBed.inject(TranslocoService).setActiveLang('de');
		fixture.detectChanges();
		expect(connection.textContent).toContain('Verbindung: Verbunden');
	});

	it('updates the selected locomotive address from the input', () => {
		const input = fixture.nativeElement.querySelector('#loco') as HTMLInputElement;

		input.value = '42';
		input.dispatchEvent(new Event('input'));

		expect(store.selectedAddr()).toBe(42);
	});

	it('sends a drive command when the speed input changes', () => {
		store.selectedAddr.set(42);
		store.dir.set('REV');

		fixture.detectChanges();

		const input = fixture.nativeElement.querySelector('#speed') as HTMLInputElement;

		input.value = '0.55';
		input.dispatchEvent(new Event('input'));

		expect(store.speedUi()).toBeCloseTo(0.55);

		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({
				type: Z21CommandName.LOCO_DRIVE,
				payload: expect.objectContaining({
					addr: 42,
					speedStep: 69,
					dir: 'REV',
					steps: 128
				})
			})
		);
	});

	it('clamps speed values before sending them', () => {
		const input = fixture.nativeElement.querySelector('#speed') as HTMLInputElement;

		input.value = '2';
		input.dispatchEvent(new Event('input'));

		expect(store.speedUi()).toBe(1);

		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({
				type: Z21CommandName.LOCO_DRIVE,
				payload: expect.objectContaining({
					speedStep: 126
				})
			})
		);
	});

	it('tracks speed dragging through pointer events', () => {
		const input = fixture.nativeElement.querySelector('#speed') as HTMLInputElement;

		input.dispatchEvent(new Event('pointerdown'));

		expect(store.draggingSpeed()).toBe(true);

		input.dispatchEvent(new Event('pointerup'));

		expect(store.draggingSpeed()).toBe(false);
	});

	it('sends an emergency stop for the selected locomotive', () => {
		store.selectedAddr.set(99);

		fixture.detectChanges();

		const button = fixture.nativeElement.querySelector('#loco-estop') as HTMLButtonElement;

		button.click();

		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({
				type: Z21CommandName.LOCO_E_STOP,
				payload: expect.objectContaining({
					addr: 99
				})
			})
		);
	});

	it('changes the locomotive direction through the UI', () => {
		store.dir.set('FWD');

		fixture.detectChanges();

		const button = fixture.nativeElement.querySelector('#loco-direction') as HTMLButtonElement;

		button.click();

		expect(store.dir()).toBe('REV');

		fixture.detectChanges();

		expect(button.textContent).toContain('Direction: Reverse');
	});

	it('renders locomotive functions in numeric order', () => {
		store.functions.set({
			10: false,
			2: true,
			1: false
		});

		fixture.detectChanges();

		const buttons = Array.from(fixture.nativeElement.querySelectorAll('[id^="loco-function-"]')) as HTMLButtonElement[];

		expect(buttons.map((button) => button.id)).toEqual(['loco-function-1', 'loco-function-2', 'loco-function-10']);
	});

	it('sends a locomotive function command from the UI', () => {
		store.selectedAddr.set(7);

		store.functions.set({
			2: false
		});

		fixture.detectChanges();

		const button = fixture.nativeElement.querySelector('#loco-function-2') as HTMLButtonElement;

		button.click();

		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({
				type: Z21CommandName.LOCO_FUNCTION_SET,
				payload: expect.objectContaining({
					addr: 7,
					fn: 2,
					on: true
				})
			})
		);
	});

	it('updates the turnout address from the input', () => {
		const input = fixture.nativeElement.querySelector('#turnout') as HTMLInputElement;

		input.value = '123';
		input.dispatchEvent(new Event('input'));

		expect(store.turnoutAddr()).toBe(123);
	});

	it('sends the diverging turnout command', () => {
		store.turnoutAddr.set(123);

		fixture.detectChanges();

		const button = fixture.nativeElement.querySelector('#turnout-diverging') as HTMLButtonElement;

		button.click();

		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({
				type: Z21CommandName.TURNOUT_SET,
				payload: expect.objectContaining({
					addr: 123,
					state: 'DIVERGING',
					pulseMs: 200
				})
			})
		);
	});

	it('toggles track power through the UI', () => {
		store.powerOn.set(false);

		fixture.detectChanges();

		const button = fixture.nativeElement.querySelector('#track-power') as HTMLButtonElement;

		button.click();

		expect(store.powerOn()).toBe(true);

		expect(send).toHaveBeenCalledWith(
			expect.objectContaining({
				type: Z21CommandName.TRACK_POWER_SET,
				payload: expect.objectContaining({
					powerOn: true
				})
			})
		);
	});

	it('forwards incoming WebSocket messages to the store', () => {
		const updateSpy = vi.spyOn(store, 'updateFromServer');

		const message: ServerToClient = {
			type: Z21ServerMessageName.TRACK_POWER,
			payload: {
				powerOn: true,
				shortCircuit: false,
				emergencyStop: false,
				programmingMode: false
			}
		};

		messageHandler?.(message);

		expect(updateSpy).toHaveBeenCalledWith(message);
	});

	it('reads a CV through the UI', async () => {
		request.mockResolvedValue({
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: 'req-1',
				cvAddress: 17,
				cvValue: 7
			}
		} satisfies CvResult);

		const addressInput = fixture.nativeElement.querySelector('#cv') as HTMLInputElement;

		addressInput.value = '17';
		addressInput.dispatchEvent(new Event('input'));

		const button = fixture.nativeElement.querySelector('#cv-read') as HTMLButtonElement;

		button.click();

		await fixture.whenStable();
		fixture.detectChanges();

		expect(request).toHaveBeenCalledOnce();

		const [messageBuilder] = request.mock.calls[0];

		expect(messageBuilder('req-1')).toEqual({
			type: Z21CommandName.CV_READ,
			payload: {
				requestId: 'req-1',
				cvAddress: 17
			}
		});

		const valueInput = fixture.nativeElement.querySelector('#cvValue') as HTMLInputElement;

		expect(valueInput.value).toBe('7');
	});

	it('writes a CV through the UI', async () => {
		request.mockResolvedValue({
			type: Z21ServerMessageName.CV_RESULT,
			payload: {
				requestId: 'req-1',
				cvAddress: 18,
				cvValue: 12
			}
		} satisfies CvResult);

		const addressInput = fixture.nativeElement.querySelector('#cv') as HTMLInputElement;

		addressInput.value = '18';
		addressInput.dispatchEvent(new Event('input'));

		const valueInput = fixture.nativeElement.querySelector('#cvValue') as HTMLInputElement;

		valueInput.value = '12';
		valueInput.dispatchEvent(new Event('input'));

		const button = fixture.nativeElement.querySelector('#cv-write') as HTMLButtonElement;

		button.click();

		await fixture.whenStable();

		expect(request).toHaveBeenCalledOnce();

		const [messageBuilder] = request.mock.calls[0];

		expect(messageBuilder('req-1')).toEqual({
			type: Z21CommandName.CV_WRITE,
			payload: {
				requestId: 'req-1',
				cvAddress: 18,
				cvValue: 12
			}
		});
	});

	it('unsubscribes from WebSocket messages on destroy', () => {
		fixture.destroy();

		expect(unsubscribe).toHaveBeenCalledOnce();
	});

	it('shows an error when reading a CV fails', async () => {
		request.mockRejectedValue(new Error('CV read failed'));

		const button = fixture.nativeElement.querySelector('#cv-read') as HTMLButtonElement;

		button.click();

		await fixture.whenStable();
		fixture.detectChanges();

		const error = fixture.nativeElement.querySelector('#cv-error') as HTMLElement;

		expect(error.textContent).toContain('CV read failed');
	});

	it('shows an error when writing a CV fails', async () => {
		request.mockRejectedValue(new Error('CV write failed'));

		const valueInput = fixture.nativeElement.querySelector('#cvValue') as HTMLInputElement;

		valueInput.value = '12';
		valueInput.dispatchEvent(new Event('input'));

		const button = fixture.nativeElement.querySelector('#cv-write') as HTMLButtonElement;

		button.click();

		await fixture.whenStable();
		fixture.detectChanges();

		const error = fixture.nativeElement.querySelector('#cv-error') as HTMLElement;

		expect(error.textContent).toContain('CV write failed');
	});

	it('shows an error when writing without a CV value', async () => {
		const button = fixture.nativeElement.querySelector('#cv-write') as HTMLButtonElement;

		button.click();

		await fixture.whenStable();
		fixture.detectChanges();

		const error = fixture.nativeElement.querySelector('#cv-error') as HTMLElement;

		expect(error.textContent).toContain('Enter a CV value.');
		expect(request).not.toHaveBeenCalled();
	});

	it('shows non-Error CV failures as text', async () => {
		request.mockRejectedValue('Connection lost');

		const button = fixture.nativeElement.querySelector('#cv-read') as HTMLButtonElement;

		button.click();

		await fixture.whenStable();
		fixture.detectChanges();

		const error = fixture.nativeElement.querySelector('#cv-error') as HTMLElement;

		expect(error.textContent).toContain('Connection lost');
	});
});
