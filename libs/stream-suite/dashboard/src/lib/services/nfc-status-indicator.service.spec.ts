/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Scopes } from '@application-platform/shared-angular';
import { NfcService } from '@application-platform/stream-suite-data-access';
import type { NfcReaderState } from '@application-platform/stream-suite-paint-protocol';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';

import { setupTestingModule } from '../../test-setup';

import { NfcStatusIndicatorService } from './nfc-status-indicator.service';

describe('NfcStatusIndicatorService', () => {
	let service: NfcStatusIndicatorService;

	const state = signal<NfcReaderState | null>(null);

	beforeEach(async () => {
		state.set(null);

		await setupTestingModule({
			providers: [
				NfcStatusIndicatorService,
				{
					provide: NfcService,
					useValue: {
						state: state.asReadonly()
					}
				}
			]
		});

		service = TestBed.inject(NfcStatusIndicatorService);
	});

	it.each([
		{
			state: 'connected',
			active: true,
			color: 'var(--fpa-success)',
			label: 'NFC verbunden'
		},
		{
			state: 'disconnected',
			active: true,
			color: 'var(--fpa-danger)',
			label: 'NFC getrennt'
		},
		{
			state: 'disabled',
			active: false,
			color: 'var(--fpa-disabled)',
			label: 'NFC deaktiviert'
		},
		{
			state: 'error',
			active: true,
			color: 'var(--fpa-warning)',
			label: 'NFC-Fehler'
		},
		{
			state: null,
			active: false,
			color: 'var(--fpa-disabled)',
			label: 'NFC nicht verfügbar'
		}
	] as const)('should represent NFC state $state', (expected) => {
		state.set(expected.state);

		expect(service.active()).toBe(expected.active);

		expect(service.color()).toBe(expected.color);

		expect(service.label()).toBe(expected.label);
	});

	it('should react to subsequent reader state changes', () => {
		state.set('connected');

		expect(service.active()).toBe(true);
		expect(service.label()).toBe('NFC verbunden');

		state.set('disconnected');

		expect(service.active()).toBe(true);
		expect(service.color()).toBe('var(--fpa-danger)');
		expect(service.label()).toBe('NFC getrennt');

		state.set('disabled');

		expect(service.active()).toBe(false);
		expect(service.label()).toBe('NFC deaktiviert');
	});

	it('should not display a connected reader after losing the backend connection', () => {
		state.set('connected');

		expect(service.active()).toBe(true);

		state.set(null);

		expect(service.active()).toBe(false);
		expect(service.label()).toBe('NFC nicht verfügbar');
	});

	it('should update the label when the active language changes', async () => {
		state.set('connected');

		expect(service.label()).toBe('NFC verbunden');

		const translocoService = TestBed.inject(TranslocoService);

		await firstValueFrom(translocoService.load(`${Scopes.STREAM_DASHBOARD}/en`));

		translocoService.setActiveLang('en');

		expect(service.label()).toBe('NFC connected');

		translocoService.setActiveLang('de');

		expect(service.label()).toBe('NFC verbunden');
	});
});
