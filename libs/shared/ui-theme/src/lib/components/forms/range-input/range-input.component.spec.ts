/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setupTestingModule } from '../../../../test-setup';

import { RangeInputComponent } from './range-input.component';
import { RangeInputService } from './range-input.service';

describe('RangeInputComponent', () => {
	let component: RangeInputComponent;
	let fixture: ComponentFixture<RangeInputComponent>;

	const getSliders = (): HTMLInputElement[] => Array.from(fixture.nativeElement.querySelectorAll('input[type="range"]'));

	const getNumericInputs = (): HTMLInputElement[] => Array.from(fixture.nativeElement.querySelectorAll('input[type="number"]'));

	const updateInput = (element: HTMLInputElement, value: string): void => {
		element.value = value;

		element.dispatchEvent(new Event('input', { bubbles: true }));

		fixture.detectChanges();
	};

	const enableRangeMode = (): void => {
		fixture.componentRef.setInput('mode', 'range');

		component.writeValue({
			from: 25,
			to: 75
		});

		fixture.detectChanges();
	};

	beforeEach(async () => {
		await setupTestingModule({
			imports: [RangeInputComponent]
		});

		fixture = TestBed.createComponent(RangeInputComponent);
		component = fixture.componentInstance;

		fixture.componentRef.setInput('min', 0);
		fixture.componentRef.setInput('max', 100);
		fixture.componentRef.setInput('label', 'Volume');
		fixture.componentRef.setInput('fromLabel', 'Minimum');
		fixture.componentRef.setInput('toLabel', 'Maximum');

		component.writeValue(40);

		fixture.detectChanges();
	});

	describe('rendering and accessibility', () => {
		it('should render a named single slider by default', () => {
			const sliders = getSliders();

			expect(sliders).toHaveLength(1);
			expect(sliders[0].value).toBe('40');
			expect(sliders[0].min).toBe('0');
			expect(sliders[0].max).toBe('100');

			expect(sliders[0].getAttribute('aria-label')).toBe('Volume');

			expect(sliders[0].getAttribute('aria-orientation')).toBe('horizontal');

			expect(getNumericInputs()).toHaveLength(0);
		});

		it('should render both handles with their accessible names and constraints', () => {
			enableRangeMode();

			const [from, to] = getSliders();

			expect(getSliders()).toHaveLength(2);

			expect(from.value).toBe('25');
			expect(to.value).toBe('75');

			expect(from.getAttribute('aria-label')).toBe('Minimum');

			expect(to.getAttribute('aria-label')).toBe('Maximum');

			expect(from.getAttribute('aria-valuemin')).toBe('0');

			expect(from.getAttribute('aria-valuemax')).toBe('75');

			expect(to.getAttribute('aria-valuemin')).toBe('25');

			expect(to.getAttribute('aria-valuemax')).toBe('100');
		});

		it('should update accessible constraints when a handle moves', () => {
			enableRangeMode();

			const [from, to] = getSliders();

			updateInput(from, '40');

			expect(to.getAttribute('aria-valuemin')).toBe('40');

			updateInput(to, '60');

			expect(from.getAttribute('aria-valuemax')).toBe('60');
		});

		it('should expose the last selectable value as the accessible maximum', () => {
			fixture.componentRef.setInput('step', 30);

			fixture.detectChanges();

			const [slider] = getSliders();

			expect(slider.getAttribute('aria-valuemax')).toBe('90');

			// Keep the native input on the full visual scale.
			expect(slider.max).toBe('100');
		});

		it('should render vertical orientation for both handles', () => {
			enableRangeMode();

			fixture.componentRef.setInput('orientation', 'vertical');

			fixture.detectChanges();

			const fieldset = fixture.nativeElement.querySelector('.fpa-range') as HTMLFieldSetElement;

			expect(fieldset.classList.contains('fpa-range-vertical')).toBe(true);

			for (const slider of getSliders()) {
				expect(slider.getAttribute('aria-orientation')).toBe('vertical');
			}
		});

		it('should hide decorative SVG content from assistive technology', () => {
			const svg = fixture.nativeElement.querySelector('.fpa-range-track') as SVGElement;

			expect(svg.getAttribute('aria-hidden')).toBe('true');
			expect(svg.getAttribute('focusable')).toBe('false');
		});

		it('should highlight the focused handle', () => {
			enableRangeMode();

			const [, to] = getSliders();

			to.dispatchEvent(new FocusEvent('focus'));

			fixture.detectChanges();

			expect(to.classList.contains('fpa-range-handle-active')).toBe(true);

			to.dispatchEvent(new FocusEvent('blur'));

			fixture.detectChanges();

			expect(to.classList.contains('fpa-range-handle-active')).toBe(false);
		});
	});

	describe('ControlValueAccessor', () => {
		it('should render external values without notifying consumers', () => {
			const onChange = vi.fn();
			const emit = vi.spyOn(component.valueChange, 'emit');

			component.registerOnChange(onChange);
			component.writeValue(70);

			fixture.detectChanges();

			expect(getSliders()[0].value).toBe('70');

			expect(onChange).not.toHaveBeenCalled();
			expect(emit).not.toHaveBeenCalled();
		});

		it('should notify consumers exactly once for a user change', () => {
			const onChange = vi.fn();
			const emit = vi.spyOn(component.valueChange, 'emit');

			component.registerOnChange(onChange);

			const [slider] = getSliders();

			updateInput(slider, '60');
			updateInput(slider, '60');

			expect(onChange).toHaveBeenCalledExactlyOnceWith(60);
			expect(emit).toHaveBeenCalledExactlyOnceWith(60);
		});

		it('should emit the complete range when one handle changes', () => {
			enableRangeMode();

			const onChange = vi.fn();
			component.registerOnChange(onChange);

			updateInput(getSliders()[1], '90');

			expect(onChange).toHaveBeenCalledExactlyOnceWith({
				from: 25,
				to: 90
			});
		});

		it('should restore the normalized native slider value', () => {
			enableRangeMode();

			const [from] = getSliders();

			updateInput(from, '90');

			expect(from.value).toBe('75');
		});

		it('should mark the control as touched only when focus leaves the component', () => {
			enableRangeMode();

			const onTouched = vi.fn();
			component.registerOnTouched(onTouched);

			const [from, to] = getSliders();

			from.dispatchEvent(
				new FocusEvent('focusout', {
					bubbles: true,
					relatedTarget: to
				})
			);

			expect(onTouched).not.toHaveBeenCalled();

			to.dispatchEvent(
				new FocusEvent('focusout', {
					bubbles: true,
					relatedTarget: null
				})
			);

			expect(onTouched).toHaveBeenCalledOnce();
		});

		it.each(['input', 'cva'])('should disable all controls through %s', async (source) => {
			enableRangeMode();

			fixture.componentRef.setInput('showInput', true);

			if (source === 'input') {
				fixture.componentRef.setInput('disabled', true);
			} else {
				component.setDisabledState(true);
			}

			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();

			const inputs = [...getSliders(), ...getNumericInputs()];

			expect(inputs).toHaveLength(4);

			expect(inputs.every((element) => element.disabled)).toBe(true);
		});
	});

	describe('numeric inputs', () => {
		beforeEach(async () => {
			fixture.componentRef.setInput('showInput', true);

			fixture.detectChanges();
			await fixture.whenStable();
			fixture.detectChanges();
		});
		it('should render a labeled numeric input in single mode', () => {
			const inputs = getNumericInputs();

			expect(inputs).toHaveLength(1);
			expect(inputs[0].value).toBe('40');

			const label = fixture.nativeElement.querySelector('theme-input label') as HTMLLabelElement;

			expect(label.htmlFor).toBe(inputs[0].id);
			expect(label.control).toBe(inputs[0]);
			expect(label.textContent?.trim()).toBe('Volume');
		});

		it('should render both numeric inputs in range mode', async () => {
			enableRangeMode();

			await fixture.whenStable();
			fixture.detectChanges();

			const inputs = getNumericInputs();

			expect(inputs).toHaveLength(2);

			const [from, to] = inputs;

			expect(from.value).toBe('25');
			expect(to.value).toBe('75');

			expect(from.max).toBe('75');
			expect(to.min).toBe('25');

			expect(from.id).not.toBe('');
			expect(to.id).not.toBe('');
			expect(from.id).not.toBe(to.id);
		});

		it('should synchronize numeric inputs when the slider changes', async () => {
			updateInput(getSliders()[0], '65');

			await fixture.whenStable();
			fixture.detectChanges();

			expect(getNumericInputs()[0].value).toBe('65');
		});

		it.each(['focusout', 'enter'])('should commit numeric input through %s', (commit) => {
			const onChange = vi.fn();
			component.registerOnChange(onChange);

			const [numeric] = getNumericInputs();

			updateInput(numeric, '65');

			expect(component.value()).toBe(40);
			expect(onChange).not.toHaveBeenCalled();

			const event =
				commit === 'enter'
					? new KeyboardEvent('keydown', {
							key: 'Enter',
							bubbles: true,
							cancelable: true
						})
					: new FocusEvent('focusout', {
							bubbles: true
						});

			numeric.dispatchEvent(event);

			fixture.detectChanges();

			expect(getSliders()[0].value).toBe('65');

			expect(onChange).toHaveBeenCalledExactlyOnceWith(65);
		});

		it('should restore the previous value after an empty numeric input', () => {
			const onChange = vi.fn();
			component.registerOnChange(onChange);

			const [numeric] = getNumericInputs();

			updateInput(numeric, '');

			numeric.dispatchEvent(
				new FocusEvent('focusout', {
					bubbles: true
				})
			);

			fixture.detectChanges();

			expect(numeric.value).toBe('40');
			expect(onChange).not.toHaveBeenCalled();
		});

		it('should restore the normalized value after an out-of-range numeric input', () => {
			const [numeric] = getNumericInputs();

			updateInput(numeric, '150');

			numeric.dispatchEvent(
				new FocusEvent('focusout', {
					bubbles: true
				})
			);

			fixture.detectChanges();

			expect(numeric.value).toBe('100');
			expect(getSliders()[0].value).toBe('100');
		});

		it('should expose the last selectable step as numeric maximum', () => {
			fixture.componentRef.setInput('step', 30);
			fixture.detectChanges();

			expect(getNumericInputs()[0].max).toBe('90');
		});
	});

	describe('component isolation', () => {
		it('should provide independent service instances and SVG identifiers', () => {
			const secondFixture = TestBed.createComponent(RangeInputComponent);

			try {
				secondFixture.componentRef.setInput('min', 0);
				secondFixture.componentRef.setInput('max', 100);
				secondFixture.componentRef.setInput('label', 'Opacity');

				secondFixture.componentInstance.writeValue(80);

				secondFixture.detectChanges();

				expect(fixture.debugElement.injector.get(RangeInputService)).not.toBe(
					secondFixture.debugElement.injector.get(RangeInputService)
				);

				expect(component.value()).toBe(40);

				expect(secondFixture.componentInstance.value()).toBe(80);

				const firstGradient = fixture.nativeElement.querySelector('linearGradient');

				const secondGradient = secondFixture.nativeElement.querySelector('linearGradient');

				expect(firstGradient.id).not.toBe(secondGradient.id);
			} finally {
				secondFixture.destroy();
			}
		});
	});

	it.each([
		['orientation', 'vertical'],
		['mode', 'range'],
		['min', -10],
		['max', 90],
		['step', 5],
		['disabled', true]
	] as const)('should cancel an active pointer when %s changes', (name, value) => {
		const service = fixture.debugElement.injector.get(RangeInputService);

		service.sliderWidth.set(124);

		expect(
			service.beginPointerInteraction(1, {
				x: 52,
				y: service.baseline
			})
		).toBe(true);

		fixture.componentRef.setInput(name, value);
		fixture.detectChanges();

		expect(service.getActivePointerId()).toBeUndefined();
		expect(service.activeHandle()).toBeNull();
	});
});
