/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';

import { CheckboxGroupComponent } from './checkbox-group.component';
import { CheckboxComponent } from './checkbox.component';

describe('CheckboxGroupComponent', () => {
	let component: CheckboxGroupComponent;
	let fixture: ComponentFixture<CheckboxGroupComponent>;

	const checkboxes = [
		{
			id: 'a',
			label: 'Option A',
			value: 'a'
		},
		{
			id: 'b',
			label: 'Option B',
			value: 'b'
		}
	];

	beforeEach(async () => {
		await setupTestingModule({
			imports: [CheckboxGroupComponent]
		});

		fixture = TestBed.createComponent(CheckboxGroupComponent);
		component = fixture.componentInstance;

		fixture.componentRef.setInput('checkboxes', checkboxes);
	});

	function getInputs(): HTMLInputElement[] {
		return Array.from(fixture.nativeElement.querySelectorAll('input[type="checkbox"]'));
	}

	function getCheckboxes(): CheckboxComponent[] {
		return fixture.debugElement.queryAll(By.directive(CheckboxComponent)).map((element) => element.injector.get(CheckboxComponent));
	}

	it('should tolerate changes and blur before Angular forms registers callbacks', () => {
		fixture.detectChanges();

		const input = getInputs()[0];
		input.checked = true;
		input.dispatchEvent(new Event('change'));
		input.dispatchEvent(new Event('blur'));

		expect(input.checked).toBe(true);
	});

	it('should render the configured checkboxes', () => {
		fixture.detectChanges();

		const inputs = getInputs();

		expect(inputs).toHaveLength(2);
		expect(inputs[0].value).toBe('a');
		expect(inputs[1].value).toBe('b');
	});

	it('should render the group label', () => {
		fixture.componentRef.setInput('label', 'Options');
		fixture.detectChanges();

		const legend = fixture.nativeElement.querySelector('legend');

		expect(legend?.textContent?.trim()).toBe('Options');
	});

	it('should use configured checked values as the initial state', () => {
		fixture.componentRef.setInput('checkboxes', [
			{
				id: 'a',
				label: 'Option A',
				value: 'a',
				checked: true
			},
			{
				id: 'b',
				label: 'Option B',
				value: 'b',
				checked: false
			}
		]);

		fixture.detectChanges();

		const inputs = getInputs();

		expect(inputs[0].checked).toBe(true);
		expect(inputs[1].checked).toBe(false);
	});

	it('should render values written by Angular forms', () => {
		component.writeValue(['b']);
		fixture.detectChanges();

		const inputs = getInputs();

		expect(inputs[0].checked).toBe(false);
		expect(inputs[1].checked).toBe(true);
	});

	it('should clear the selection when writeValue receives null', () => {
		component.writeValue(['a', 'b']);
		component.writeValue(null);

		fixture.detectChanges();

		const inputs = getInputs();

		expect(inputs.every((input) => !input.checked)).toBe(true);
	});

	it('should propagate a checked value and emit the changed checkbox', () => {
		const onChange = vi.fn();
		const emitSpy = vi.spyOn(component.changeCheckbox, 'emit');

		component.registerOnChange(onChange);

		fixture.detectChanges();

		const input = getInputs()[0];

		input.checked = true;
		input.dispatchEvent(new Event('change'));

		expect(onChange).toHaveBeenCalledWith(['a']);
		expect(emitSpy).toHaveBeenCalledWith({
			...checkboxes[0],
			checked: true
		});
	});

	it('should remove an unchecked value', () => {
		const onChange = vi.fn();

		component.writeValue(['a', 'b']);
		component.registerOnChange(onChange);

		fixture.detectChanges();

		const input = getInputs()[0];

		input.checked = false;
		input.dispatchEvent(new Event('change'));

		expect(onChange).toHaveBeenCalledWith(['b']);
	});

	it('should mark the control as touched on blur', () => {
		const onTouched = vi.fn();

		component.registerOnTouched(onTouched);
		fixture.detectChanges();

		getInputs()[0].dispatchEvent(new Event('blur'));

		expect(onTouched).toHaveBeenCalledOnce();
	});

	it('should disable all checkboxes through the CVA', () => {
		component.setDisabledState(true);
		fixture.detectChanges();

		expect(getInputs().every((input) => input.disabled)).toBe(true);
	});

	it('should respect the disabled state of individual checkboxes', () => {
		fixture.componentRef.setInput('checkboxes', [
			{
				id: 'a',
				label: 'Option A',
				value: 'a',
				disabled: true
			},
			{
				id: 'b',
				label: 'Option B',
				value: 'b'
			}
		]);

		fixture.detectChanges();

		const inputs = getInputs();

		expect(inputs[0].disabled).toBe(true);
		expect(inputs[1].disabled).toBe(false);
	});

	it('should associate the description and validation error with the group', () => {
		fixture.componentRef.setInput('description', 'Select your preferences');
		fixture.componentRef.setInput('error', 'Select at least one option');
		fixture.detectChanges();

		const fieldset: HTMLFieldSetElement = fixture.nativeElement.querySelector('fieldset');
		const description: HTMLElement = fixture.nativeElement.querySelector('.fpa-checkbox-group-description');
		const error: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');

		expect(description.textContent?.trim()).toBe('Select your preferences');
		expect(error.textContent?.trim()).toBe('Select at least one option');
		expect(fieldset.getAttribute('aria-describedby')).toBe(`${description.id} ${error.id}`);
		expect(fieldset.getAttribute('aria-invalid')).toBe('true');

		fixture.componentRef.setInput('error', '');
		fixture.detectChanges();

		expect(fieldset.getAttribute('aria-describedby')).toBe(description.id);
		expect(fieldset.hasAttribute('aria-invalid')).toBe(false);
		expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();

		fixture.componentRef.setInput('description', '');
		fixture.detectChanges();

		expect(fieldset.hasAttribute('aria-describedby')).toBe(false);
	});

	it('should manage partial selection and propagate one form update per bulk action', () => {
		const onChange = vi.fn();
		const emitSpy = vi.spyOn(component.changeCheckbox, 'emit');

		component.registerOnChange(onChange);

		fixture.componentRef.setInput('selectAllLabel', 'Select all');
		component.writeValue(['a']);
		fixture.detectChanges();

		const [selectAll, first, second] = getInputs();

		expect(selectAll.indeterminate).toBe(true);
		expect(selectAll.checked).toBe(false);
		expect(first.checked).toBe(true);
		expect(second.checked).toBe(false);

		selectAll.click();
		fixture.detectChanges();

		expect(selectAll.checked).toBe(true);
		expect(selectAll.indeterminate).toBe(false);
		expect(first.checked).toBe(true);
		expect(second.checked).toBe(true);

		expect(onChange).toHaveBeenCalledOnce();
		expect(onChange).toHaveBeenCalledWith(['a', 'b']);

		expect(emitSpy).toHaveBeenCalledOnce();
		expect(emitSpy).toHaveBeenCalledWith({
			...checkboxes[1],
			checked: true
		});

		selectAll.click();
		fixture.detectChanges();

		expect(selectAll.checked).toBe(false);
		expect(selectAll.indeterminate).toBe(false);
		expect(first.checked).toBe(false);
		expect(second.checked).toBe(false);

		expect(onChange).toHaveBeenCalledTimes(2);
		expect(onChange).toHaveBeenLastCalledWith([]);
		expect(emitSpy).toHaveBeenCalledTimes(3);
	});

	it('should preserve disabled options and exclude them from the selection state', () => {
		const onChange = vi.fn();

		component.registerOnChange(onChange);

		fixture.componentRef.setInput('selectAllLabel', 'Select all');
		fixture.componentRef.setInput('checkboxes', [
			checkboxes[0],
			{
				...checkboxes[1],
				disabled: true,
				checked: true
			}
		]);

		fixture.detectChanges();

		const [selectAll, first, second] = getInputs();

		expect(selectAll.checked).toBe(false);
		expect(selectAll.indeterminate).toBe(false);
		expect(second.checked).toBe(true);
		expect(second.disabled).toBe(true);

		selectAll.click();
		fixture.detectChanges();

		expect(selectAll.checked).toBe(true);
		expect(first.checked).toBe(true);
		expect(second.checked).toBe(true);
		expect(onChange).toHaveBeenLastCalledWith(['b', 'a']);

		selectAll.click();
		fixture.detectChanges();

		expect(selectAll.checked).toBe(false);
		expect(first.checked).toBe(false);
		expect(second.checked).toBe(true);
		expect(onChange).toHaveBeenLastCalledWith(['b']);
	});

	it('should disable select all when no selectable options are available', () => {
		fixture.componentRef.setInput('selectAllLabel', 'Select all');
		fixture.componentRef.setInput('checkboxes', []);
		fixture.detectChanges();

		const selectAll = getInputs()[0];

		expect(selectAll.disabled).toBe(true);
		expect(selectAll.checked).toBe(false);
		expect(selectAll.indeterminate).toBe(false);

		fixture.componentRef.setInput(
			'checkboxes',
			checkboxes.map((checkbox) => ({
				...checkbox,
				disabled: true
			}))
		);

		fixture.detectChanges();

		expect(selectAll.disabled).toBe(true);

		fixture.componentRef.setInput('checkboxes', checkboxes);
		fixture.detectChanges();

		expect(selectAll.disabled).toBe(false);
	});

	it('should synchronize select all with programmatic changes and reset', () => {
		const onChange = vi.fn();
		const emitSpy = vi.spyOn(component.changeCheckbox, 'emit');

		component.registerOnChange(onChange);

		fixture.componentRef.setInput('selectAllLabel', 'Select all');
		fixture.detectChanges();

		const selectAll = getInputs()[0];

		component.writeValue(['a', 'b']);
		fixture.detectChanges();

		expect(selectAll.checked).toBe(true);
		expect(selectAll.indeterminate).toBe(false);

		component.writeValue(['b']);
		fixture.detectChanges();

		expect(selectAll.checked).toBe(false);
		expect(selectAll.indeterminate).toBe(true);

		component.writeValue(null);
		fixture.detectChanges();

		expect(selectAll.checked).toBe(false);
		expect(selectAll.indeterminate).toBe(false);

		expect(onChange).not.toHaveBeenCalled();
		expect(emitSpy).not.toHaveBeenCalled();
	});

	it('should ignore redundant and disabled checkbox events', () => {
		const onChange = vi.fn();
		const emitSpy = vi.spyOn(component.changeCheckbox, 'emit');

		component.registerOnChange(onChange);

		fixture.componentRef.setInput('selectAllLabel', 'Select all');
		fixture.componentRef.setInput('checkboxes', [
			checkboxes[0],
			{
				...checkboxes[1],
				disabled: true
			}
		]);

		fixture.detectChanges();

		const [selectAll, first, second] = getCheckboxes();

		first.checkedChange.emit(false);
		second.checkedChange.emit(true);
		selectAll.checkedChange.emit(false);

		expect(onChange).not.toHaveBeenCalled();
		expect(emitSpy).not.toHaveBeenCalled();

		component.setDisabledState(true);
		fixture.detectChanges();

		first.checkedChange.emit(true);
		selectAll.checkedChange.emit(true);

		expect(onChange).not.toHaveBeenCalled();
		expect(emitSpy).not.toHaveBeenCalled();
	});
});
