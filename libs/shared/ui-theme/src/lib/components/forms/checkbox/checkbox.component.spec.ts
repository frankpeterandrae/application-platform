/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';

import { CheckboxComponent } from './checkbox.component';

describe('CheckboxComponent', () => {
	let fixture: ComponentFixture<CheckboxComponent>;
	let component: CheckboxComponent;
	let input: HTMLInputElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [CheckboxComponent]
		});

		fixture = TestBed.createComponent(CheckboxComponent);
		component = fixture.componentInstance;

		fixture.componentRef.setInput('label', 'Newsletter');
		fixture.detectChanges();

		input = fixture.nativeElement.querySelector('input');
	});

	it('should associate the label with generated and explicit control IDs', () => {
		const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');

		expect(input.id).not.toBe('');
		expect(label.htmlFor).toBe(input.id);
		expect(label.textContent?.trim()).toBe('Newsletter');

		fixture.componentRef.setInput('id', 'newsletter');
		fixture.componentRef.setInput('value', 'subscribe');
		fixture.detectChanges();

		expect(input.id).toBe('newsletter');
		expect(label.htmlFor).toBe('newsletter');
		expect(input.value).toBe('subscribe');
	});

	it('should update the checked, indeterminate and invalid states', () => {
		fixture.componentRef.setInput('checked', true);
		fixture.componentRef.setInput('indeterminate', true);
		fixture.componentRef.setInput('invalid', true);
		fixture.detectChanges();

		expect(input.checked).toBe(true);
		expect(input.indeterminate).toBe(true);
		expect(input.getAttribute('aria-invalid')).toBe('true');

		input.click();
		fixture.detectChanges();

		expect(input.checked).toBe(false);
		expect(input.indeterminate).toBe(false);

		fixture.componentRef.setInput('invalid', false);
		fixture.detectChanges();

		expect(input.hasAttribute('aria-invalid')).toBe(false);
	});

	it('should apply and reset form values without emitting changes', () => {
		const onChange = vi.fn();
		const emitSpy = vi.spyOn(component.checkedChange, 'emit');

		component.registerOnChange(onChange);

		component.writeValue(true);
		fixture.detectChanges();

		expect(input.checked).toBe(true);

		component.writeValue(null);
		fixture.detectChanges();

		expect(input.checked).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
		expect(emitSpy).not.toHaveBeenCalled();
	});

	it('should propagate user changes and blur events', () => {
		const onChange = vi.fn();
		const onTouched = vi.fn();
		const changeSpy = vi.spyOn(component.checkedChange, 'emit');
		const blurSpy = vi.spyOn(component.blurred, 'emit');

		component.registerOnChange(onChange);
		component.registerOnTouched(onTouched);

		input.click();
		fixture.detectChanges();

		expect(input.checked).toBe(true);
		expect(onChange).toHaveBeenCalledWith(true);
		expect(changeSpy).toHaveBeenCalledWith(true);

		input.click();
		fixture.detectChanges();

		expect(input.checked).toBe(false);
		expect(onChange).toHaveBeenLastCalledWith(false);
		expect(changeSpy).toHaveBeenLastCalledWith(false);

		input.dispatchEvent(new Event('blur'));

		expect(onTouched).toHaveBeenCalledOnce();
		expect(blurSpy).toHaveBeenCalledOnce();
	});

	it('should respect both disabled sources and ignore change events while disabled', () => {
		const onChange = vi.fn();
		const emitSpy = vi.spyOn(component.checkedChange, 'emit');

		component.registerOnChange(onChange);
		component.setDisabledState(true);
		fixture.detectChanges();

		expect(input.disabled).toBe(true);

		input.dispatchEvent(new Event('change'));

		expect(onChange).not.toHaveBeenCalled();
		expect(emitSpy).not.toHaveBeenCalled();

		fixture.componentRef.setInput('disabled', true);
		component.setDisabledState(false);
		fixture.detectChanges();

		expect(input.disabled).toBe(true);

		fixture.componentRef.setInput('disabled', false);
		fixture.detectChanges();

		expect(input.disabled).toBe(false);
	});
});
