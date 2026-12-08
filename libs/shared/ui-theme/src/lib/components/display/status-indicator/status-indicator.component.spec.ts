/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { setupTestingModule } from '../../../../test-setup';
import { ThemeColorDefinition } from '../../../enums';

import { StatusIndicatorComponent } from './status-indicator.component';

describe('StatusIndicatorComponent', () => {
	let fixture: ComponentFixture<StatusIndicatorComponent>;
	let host: HTMLElement;
	let led: HTMLElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [StatusIndicatorComponent]
		});

		fixture = TestBed.createComponent(StatusIndicatorComponent);
		fixture.componentRef.setInput('label', 'Disconnected');
		fixture.detectChanges();

		host = fixture.nativeElement as HTMLElement;
		led = host.querySelector<HTMLElement>('.fpa-status-indicator-led')!;
	});

	it('should be inactive by default', () => {
		expect(host.classList.contains('fpa-status-indicator-active')).toBe(false);
	});

	it('should activate the LED', () => {
		fixture.componentRef.setInput('active', true);
		fixture.detectChanges();

		expect(host.classList.contains('fpa-status-indicator-active')).toBe(true);
	});

	it('should deactivate the LED', () => {
		fixture.componentRef.setInput('active', true);
		fixture.detectChanges();

		fixture.componentRef.setInput('active', false);
		fixture.detectChanges();

		expect(host.classList.contains('fpa-status-indicator-active')).toBe(false);
	});

	it('should use the default color', () => {
		expect(host.style.getPropertyValue('--fpa-status-indicator-color')).toBe(ThemeColorDefinition.SUCCESS);
	});

	it('should accept a custom color', () => {
		fixture.componentRef.setInput('color', '#ff5500');
		fixture.detectChanges();

		expect(host.style.getPropertyValue('--fpa-status-indicator-color')).toBe('#ff5500');
	});

	it('should update the color reactively', () => {
		fixture.componentRef.setInput('color', '#ff0000');
		fixture.detectChanges();

		fixture.componentRef.setInput('color', '#00ff00');
		fixture.detectChanges();

		expect(host.style.getPropertyValue('--fpa-status-indicator-color')).toBe('#00ff00');
	});

	it('should keep color independent of active state', () => {
		fixture.componentRef.setInput('active', false);
		fixture.componentRef.setInput('color', '#abcdef');
		fixture.detectChanges();

		expect(host.style.getPropertyValue('--fpa-status-indicator-color')).toBe('#abcdef');

		expect(host.classList.contains('fpa-status-indicator-active')).toBe(false);
	});

	it('should render the provided label', () => {
		expect(host.querySelector('.fpa-status-indicator-label')?.textContent?.trim()).toBe('Disconnected');
	});

	it('should update the label reactively', () => {
		fixture.componentRef.setInput('label', 'Connected');
		fixture.detectChanges();

		expect(host.querySelector('.fpa-status-indicator-label')?.textContent?.trim()).toBe('Connected');
	});

	it('should expose an accessible status', () => {
		expect(host.getAttribute('role')).toBe('status');
		expect(host.getAttribute('aria-live')).toBe('polite');
		expect(host.getAttribute('aria-atomic')).toBe('true');

		expect(led.getAttribute('aria-hidden')).toBe('true');
		expect(host.textContent?.trim()).toBe('Disconnected');
	});

	it('should support multiple independent instances', () => {
		const secondFixture = TestBed.createComponent(StatusIndicatorComponent);

		secondFixture.componentRef.setInput('label', 'Track off');
		secondFixture.componentRef.setInput('active', true);
		secondFixture.componentRef.setInput('color', 'var(--fpa-danger)');

		secondFixture.detectChanges();

		const secondHost = secondFixture.nativeElement as HTMLElement;

		expect(host.textContent?.trim()).toBe('Disconnected');
		expect(secondHost.textContent?.trim()).toBe('Track off');

		expect(host.classList.contains('fpa-status-indicator-active')).toBe(false);

		expect(secondHost.classList.contains('fpa-status-indicator-active')).toBe(true);

		expect(secondHost.style.getPropertyValue('--fpa-status-indicator-color')).toBe('var(--fpa-danger)');

		secondFixture.destroy();
	});

	it('should support usage without a label', () => {
		const emptyFixture = TestBed.createComponent(StatusIndicatorComponent);
		emptyFixture.detectChanges();

		const element = emptyFixture.nativeElement as HTMLElement;

		expect(element.querySelector('.fpa-status-indicator-label')).toBeNull();

		expect(element.querySelector('.fpa-status-indicator-led')).not.toBeNull();

		emptyFixture.destroy();
	});

	it('should remove the label when it becomes empty', () => {
		fixture.componentRef.setInput('label', '');
		fixture.detectChanges();

		expect(host.querySelector('.fpa-status-indicator-label')).toBeNull();
	});

	it('should render the label before the LED', () => {
		expect(host.firstElementChild?.classList.contains('fpa-status-indicator-label')).toBe(true);

		expect(host.lastElementChild?.classList.contains('fpa-status-indicator-led')).toBe(true);
	});

	it('should support an accessible label without visible text', () => {
		fixture.componentRef.setInput('label', '');
		fixture.componentRef.setInput('ariaLabel', 'Connected');
		fixture.detectChanges();

		expect(host.getAttribute('aria-label')).toBe('Connected');

		expect(host.querySelector('.fpa-status-indicator-label')).toBeNull();
	});
});
