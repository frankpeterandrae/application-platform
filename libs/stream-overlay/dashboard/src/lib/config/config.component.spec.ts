/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Scopes } from '@application-platform/shared-ui';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

import { setupTestingModule } from '../../test-setup';

import { ConfigComponent } from './config.component';

describe('ConfigComponent', () => {
	let fixture: ComponentFixture<ConfigComponent>;
	let element: HTMLElement;
	let http: HttpTestingController;
	let authorizationResult: string | null;
	const redirectUri = 'http://localhost:3000/api/twitch/config/callback';

	beforeEach(async () => {
		authorizationResult = null;
		await setupTestingModule({
			imports: [ConfigComponent],
			providers: [
				provideRouter([]),
				provideHttpClient(),
				provideHttpClientTesting(),
				{ provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: (): string | null => authorizationResult } } } }
			]
		});
		fixture = TestBed.createComponent(ConfigComponent);
		fixture.detectChanges();
		element = fixture.nativeElement as HTMLElement;
		http = TestBed.inject(HttpTestingController);
		http.expectOne('/api/twitch/config/redirect-uri').flush({ redirectUri });
		fixture.detectChanges();
	});

	afterEach(() => http.verify());

	it('tries OAuth without a browser key and offers manual authorization on HTTP 401', () => {
		const button = element.querySelector<HTMLButtonElement>('fieldset button')!;
		expect(element.textContent).toContain(redirectUri);

		expect(button.disabled).toBe(false);
		expect(element.querySelector('input#twitch-config-key')).toBeNull();
		button.click();
		const automaticRequest = http.expectOne({ method: 'POST', url: '/api/twitch/config/authorize' });
		expect(automaticRequest.request.headers.has('Authorization')).toBe(false);
		automaticRequest.flush(null, { status: 401, statusText: 'Unauthorized' });
		fixture.detectChanges();
		expect(element.querySelector('output')?.textContent).toContain('Konfigurationsschlüssel erforderlich');

		const keyInput = element.querySelector<HTMLInputElement>('input#twitch-config-key')!;
		keyInput.value = 'operator-key';
		keyInput.dispatchEvent(new Event('input', { bubbles: true }));
		button.click();
		const request = http.expectOne({ method: 'POST', url: '/api/twitch/config/authorize' });
		expect(request.request.headers.get('Authorization')).toBe('Bearer operator-key');
		request.flush(null, { status: 401, statusText: 'Unauthorized' });
		fixture.detectChanges();
		expect(element.querySelector('output')?.textContent).toContain('Konfigurationsschlüssel ist ungültig');
	});

	it.each([
		[400, 'demselben Hostnamen und Protokoll'],
		[503, 'Speichere zuerst die Twitch-App'],
		[500, 'Twitch-Zugang konnte nicht geprüft oder gespeichert werden']
	])('shows the localized OAuth error for HTTP %i', (status, message) => {
		element.querySelector<HTMLButtonElement>('fieldset button')!.click();
		http.expectOne({ method: 'POST', url: '/api/twitch/config/authorize' }).flush(null, { status, statusText: 'Request failed' });
		fixture.detectChanges();

		expect(element.querySelector('output')?.textContent).toContain(message);
	});

	it.each([
		[400, 'Gib die Client-ID und das Client Secret ein'],
		[500, 'Twitch-App konnte nicht gespeichert werden']
	])('shows the localized app save error for HTTP %i', (status, message) => {
		setInput(element.querySelector<HTMLInputElement>('input#twitch-client-id')!, 'client');
		setInput(element.querySelector<HTMLInputElement>('input#twitch-client-secret')!, 'secret');
		fixture.detectChanges();
		element.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
		http.expectOne({ method: 'PUT', url: '/api/twitch/config/app' }).flush(null, { status, statusText: 'Request failed' });
		fixture.detectChanges();

		expect(element.querySelector('output')?.textContent).toContain(message);
	});

	it.each([
		['connected', 'Twitch-Konto verbunden'],
		['denied', 'Twitch-Autorisierung wurde abgebrochen'],
		['expired', 'Twitch-Autorisierung ist abgelaufen'],
		['failed', 'Twitch-Konto konnte nicht verbunden werden']
	])('shows the localized OAuth callback result %s', (result, message) => {
		fixture.destroy();
		authorizationResult = result;
		fixture = TestBed.createComponent(ConfigComponent);
		fixture.detectChanges();
		http.expectOne('/api/twitch/config/redirect-uri').flush({ redirectUri });
		fixture.detectChanges();

		expect((fixture.nativeElement as HTMLElement).querySelector('output')?.textContent).toContain(message);
	});

	it('requires a permission before contacting Twitch', () => {
		element.querySelector<HTMLInputElement>('fieldset input[type="checkbox"]')!.click();
		element.querySelector<HTMLButtonElement>('fieldset button')!.click();
		fixture.detectChanges();
		http.expectNone('/api/twitch/config/authorize');
		expect(element.querySelector('output')?.textContent).toContain('mindestens eine Berechtigung');
	});

	it('updates an existing status message when the language changes', async () => {
		element.querySelector<HTMLButtonElement>('fieldset button')!.click();
		http.expectOne({ method: 'POST', url: '/api/twitch/config/authorize' }).flush(null, { status: 401, statusText: 'Unauthorized' });
		fixture.detectChanges();
		expect(element.querySelector('output')?.textContent).toContain('Konfigurationsschlüssel erforderlich');

		const translations = TestBed.inject(TranslocoService);
		await firstValueFrom(translations.load(`${Scopes.STREAM_DASHBOARD}/en`));
		translations.setActiveLang('en');
		fixture.detectChanges();

		expect(element.querySelector('output')?.textContent).toContain('A configuration key is required');
	});

	it('saves trimmed app credentials and clears the fields on success', () => {
		const id = element.querySelector<HTMLInputElement>('input#twitch-client-id')!;
		const secret = element.querySelector<HTMLInputElement>('input#twitch-client-secret')!;
		setInput(id, ' client ');
		setInput(secret, ' secret ');
		fixture.detectChanges();
		element.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
		const request = http.expectOne({ method: 'PUT', url: '/api/twitch/config/app' });
		expect(request.request.body).toEqual({ clientId: 'client', clientSecret: 'secret' });
		request.flush(null);
		fixture.detectChanges();
		expect(id.value).toBe('');
		expect(secret.value).toBe('');
		expect(element.querySelector('output')?.textContent).toContain('Overlay-Server neu');
	});

	it('preserves a rejected refresh token and clears it after a successful retry', () => {
		const refreshToken = element.querySelector<HTMLInputElement>('input#twitch-refresh-token')!;
		const button = element.querySelector<HTMLButtonElement>('details button')!;
		setInput(refreshToken, ' token ');
		fixture.detectChanges();
		button.click();
		const request = http.expectOne({ method: 'PUT', url: '/api/twitch/config' });
		expect(request.request.body).toEqual({ refreshToken: 'token' });
		request.flush(null, { status: 400, statusText: 'Bad Request' });
		fixture.detectChanges();
		expect(refreshToken.value).toBe(' token ');
		expect(element.querySelector('output')?.textContent).toContain('Refresh-Token abgelehnt');

		button.click();
		http.expectOne({ method: 'PUT', url: '/api/twitch/config' }).flush(null);
		fixture.detectChanges();
		expect(refreshToken.value).toBe('');
		expect(element.querySelector('output')?.textContent).toContain('geprüft und gespeichert');
	});
});

/** Updates an input through its native input event. */
function setInput(input: HTMLInputElement, value: string): void {
	input.value = value;
	input.dispatchEvent(new Event('input', { bubbles: true }));
}
