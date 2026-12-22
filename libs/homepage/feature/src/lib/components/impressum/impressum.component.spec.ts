import { HttpTestingController } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { provideFastSVG } from '@push-based/ngx-fast-svg';

import { setupTestingModule } from '../../../test-setup';

import { IMPRESSUM_CONFIG_URL } from './impressum-config';
import { ImpressumComponent } from './impressum.component';

describe(ImpressumComponent.name, () => {
	let fixture: ComponentFixture<ImpressumComponent>;
	let http: HttpTestingController;
	let page: HTMLElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [ImpressumComponent],
			providers: [
				provideFastSVG({ url: () => 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E' })
			]
		});
		http = TestBed.inject(HttpTestingController);
		fixture = TestBed.createComponent(ImpressumComponent);
		fixture.detectChanges();
		page = fixture.nativeElement as HTMLElement;
	});

	afterEach(() => http.verify());

	it('announces loading and displays localized contact details once received', async () => {
		expect(page.querySelector('[aria-live="polite"]')?.textContent).toContain('Loading legal notice');
		http.expectOne(IMPRESSUM_CONFIG_URL).flush({
			name: 'Example Operator',
			address: ['Example Street 1', '12345 Example City'],
			email: 'operator@example.test',
			additionalInformation: ['Further information']
		});
		fixture.detectChanges();

		expect(page.querySelector('address')?.textContent).toContain('Example Operator');
		expect(page.querySelector('address')?.textContent).toContain('12345 Example City');
		expect(Array.from(page.querySelectorAll('h2'), (heading) => heading.textContent?.trim())).toEqual([
			'Provider',
			'Contact',
			'Additional information'
		]);
		expect(page.querySelector('a.fpa-link')?.getAttribute('href')).toBe('mailto:operator@example.test');
		expect(page.textContent).toContain('Further information');
		expect(page.textContent).not.toContain('Loading legal notice');

		TestBed.inject(TranslocoService).setActiveLang('de');
		await fixture.whenStable();
		fixture.detectChanges();

		expect(page.querySelector('h1')?.textContent).toBe('Impressum');
		expect(Array.from(page.querySelectorAll('h2'), (heading) => heading.textContent?.trim())).toEqual([
			'Anbieter',
			'Kontakt',
			'Weitere Angaben'
		]);
	});

	it.each([
		['missing data', null],
		['an empty address', { name: 'Example Operator', address: [], email: 'operator@example.test' }],
		['a domain without a suffix', { name: 'Example Operator', address: ['Example Street 1'], email: 'operator@example' }],
		['an email with a query', { name: 'Example Operator', address: ['Example Street 1'], email: 'operator@example.test?subject=test' }]
	])('shows a localized error for %s', (_, config) => {
		// Angular treats a null body as a 204 unless a success status is explicit.
		http.expectOne(IMPRESSUM_CONFIG_URL).flush(config, { status: 200, statusText: 'OK' });
		fixture.detectChanges();

		expect(page.textContent).toContain('The legal notice is currently unavailable.');
		expect(page.querySelector('address')).toBeNull();
	});

	it('handles a missing configuration', () => {
		http.expectOne(IMPRESSUM_CONFIG_URL).flush(null, { status: 404, statusText: 'Not Found' });
		fixture.detectChanges();

		expect(page.textContent).toContain('The legal notice is currently unavailable.');
	});
});
