/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, forwardRef, inject, input, linkedSignal, output, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { ControlIdService } from '../control-id.service';

/**
 * Native checkbox supporting standalone usage and Angular forms.
 */
@Component({
	selector: 'theme-checkbox',
	host: {
		'[attr.id]': 'null'
	},
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => CheckboxComponent),
			multi: true
		}
	],
	templateUrl: './checkbox.component.html',
	styleUrl: './checkbox.component.scss'
})
export class CheckboxComponent implements ControlValueAccessor {
	private readonly generatedId = inject(ControlIdService).generateId('checkbox');

	public readonly id = input('');
	public readonly label = input.required<string>();
	public readonly value = input('on');
	public readonly checked = input(false);
	public readonly disabled = input(false);
	public readonly indeterminate = input(false);
	public readonly invalid = input(false);

	public readonly checkedChange = output<boolean>();
	public readonly blurred = output<void>();

	protected readonly controlId = computed(() => this.id().trim() || this.generatedId);
	protected readonly isChecked = linkedSignal(() => this.checked());
	protected readonly isIndeterminate = linkedSignal(() => this.indeterminate());
	protected readonly formDisabled = signal(false);
	protected readonly animate = signal(false);
	protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

	private propagateChange: (value: boolean) => void = () => undefined;
	private propagateTouch: () => void = () => undefined;

	/**
	 * Updates the checkbox state from Angular forms.
	 * @param value The new checkbox value.
	 */
	public writeValue(value: boolean | null | undefined): void {
		this.animate.set(false);
		this.isChecked.set(value ?? false);
	}

	/**
	 * Registers the Angular forms change callback.
	 * @param fn The change callback.
	 */
	public registerOnChange(fn: (value: boolean) => void): void {
		this.propagateChange = fn;
	}

	/**
	 * Registers the Angular forms touched callback.
	 * @param fn The touched callback.
	 */
	public registerOnTouched(fn: () => void): void {
		this.propagateTouch = fn;
	}

	/**
	 * Updates the disabled state from Angular forms.
	 * @param isDisabled Whether the form control is disabled.
	 */
	public setDisabledState(isDisabled: boolean): void {
		this.formDisabled.set(isDisabled);
	}

	protected onChange(checked: boolean): void {
		if (this.isDisabled()) {
			return;
		}

		this.animate.set(checked);
		this.isChecked.set(checked);
		this.isIndeterminate.set(false);

		this.propagateChange(checked);
		this.checkedChange.emit(checked);
	}

	protected onBlur(): void {
		this.propagateTouch();
		this.blurred.emit();
	}
}
