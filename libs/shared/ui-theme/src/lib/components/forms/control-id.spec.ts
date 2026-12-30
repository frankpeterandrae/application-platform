/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { setupTestingModule } from '../../../test-setup';

import { InputComponent } from './input/input.component';
import { SelectComponent } from './select/select.component';
import { TextareaComponent } from './textarea/textarea.component';

type FormControlComponent = InputComponent | TextareaComponent | SelectComponent;

interface ControlTestCase {
	component: Type<FormControlComponent>;
	selector: string;
}

const controls: ControlTestCase[] = [
	{
		component: InputComponent,
		selector: 'input'
	},
	{
		component: TextareaComponent,
		selector: 'textarea'
	},
	{
		component: SelectComponent,
		selector: 'button[role="combobox"]'
	}
];

describe.each(controls)('$selector control ID', ({ component, selector }) => {
	let fixture: ComponentFixture<FormControlComponent>;
	let secondFixture: ComponentFixture<FormControlComponent> | undefined;

	const getControl = (): HTMLElement => fixture.nativeElement.querySelector(selector) as HTMLElement;

	const getLabel = (): HTMLLabelElement => fixture.nativeElement.querySelector('label') as HTMLLabelElement;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [component]
		});

		fixture = TestBed.createComponent(component);
		fixture.componentRef.setInput('label', 'Test control');
		fixture.detectChanges();
	});

	afterEach(() => {
		fixture.nativeElement.remove();
		secondFixture?.nativeElement.remove();
		secondFixture = undefined;
	});

	it('should generate a stable ID when no ID is provided', () => {
		const initialId = getControl().id;

		expect(initialId).not.toBe('');

		fixture.detectChanges();

		expect(getControl().id).toBe(initialId);
	});

	it('should generate unique IDs for multiple instances', () => {
		secondFixture = TestBed.createComponent(component);
		secondFixture.componentRef.setInput('label', 'Second control');
		secondFixture.detectChanges();

		const secondControl = secondFixture.nativeElement.querySelector(selector) as HTMLElement;
		const secondLabel = secondFixture.nativeElement.querySelector('label') as HTMLLabelElement;

		expect(secondControl.id).not.toBe('');
		expect(secondControl.id).not.toBe(getControl().id);
		expect(getLabel().control).toBe(getControl());
		expect(secondLabel.control).toBe(secondControl);
	});

	it.each([true, false])('should associate the label with the control when isDynamic is %s', (isDynamic) => {
		fixture.componentRef.setInput('isDynamic', isDynamic);
		fixture.detectChanges();

		expect(getLabel().htmlFor).toBe(getControl().id);
		expect(getLabel().control).toBe(getControl());
	});

	it.each(['', '   '])('should restore the generated ID when the explicit ID is replaced with "%s"', (emptyId) => {
		const generatedId = getControl().id;

		fixture.componentRef.setInput('id', 'custom-control');
		fixture.detectChanges();

		expect(getControl().id).toBe('custom-control');
		expect(getLabel().control).toBe(getControl());

		fixture.componentRef.setInput('id', emptyId);
		fixture.detectChanges();

		expect(getControl().id).toBe(generatedId);
		expect(getLabel().control).toBe(getControl());
	});
});

@Component({
	selector: 'theme-control-id-test-host',
	imports: [InputComponent, TextareaComponent, SelectComponent],
	template: `
		<theme-input id="username" label="Username" />
		<theme-textarea id="description" label="Description" />
		<theme-select id="country" label="Country" />
	`
})
class ControlIdTestHostComponent {}

describe('Static control IDs', () => {
	let fixture: ComponentFixture<ControlIdTestHostComponent>;

	beforeEach(async () => {
		await setupTestingModule({
			imports: [ControlIdTestHostComponent]
		});

		fixture = TestBed.createComponent(ControlIdTestHostComponent);
		fixture.detectChanges();
	});

	it.each([
		{ host: 'theme-input', selector: 'input', id: 'username' },
		{ host: 'theme-textarea', selector: 'textarea', id: 'description' },
		{ host: 'theme-select', selector: 'button[role="combobox"]', id: 'country' }
	])('should assign the static ID only to the native control of $host', ({ host, selector, id }) => {
		const element = fixture.nativeElement as HTMLElement;
		const controlHost = element.querySelector(host) as HTMLElement;
		const control = controlHost.querySelector(selector) as HTMLElement;
		const label = controlHost.querySelector('label') as HTMLLabelElement;

		expect(controlHost.hasAttribute('id')).toBe(false);
		expect(control.id).toBe(id);
		expect(element.querySelectorAll(`#${id}`)).toHaveLength(1);
		expect(label.control).toBe(control);
	});
});
