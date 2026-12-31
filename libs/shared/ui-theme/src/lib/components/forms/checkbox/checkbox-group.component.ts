/*
 * Copyright (c) 2026-2027. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { ControlIdService } from '../control-id.service';

import { type CheckboxConfig } from './checkbox-config.model';
import { CheckboxComponent } from './checkbox.component';

/**
 * Groups multiple checkboxes into an Angular forms-compatible control.
 */
@Component({
	selector: 'theme-checkbox-group',
	imports: [CheckboxComponent],
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => CheckboxGroupComponent),
			multi: true
		}
	],
	templateUrl: './checkbox-group.component.html',
	styleUrl: './checkbox-group.component.scss'
})
export class CheckboxGroupComponent implements ControlValueAccessor {
	public readonly label = input('');
	public readonly description = input('');
	public readonly checkboxes = input<CheckboxConfig[]>([]);
	public readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
	public readonly disabled = input(false);
	public readonly error = input('');
	public readonly selectAllLabel = input('');

	public readonly changeCheckbox = output<CheckboxConfig>();

	protected readonly groupId = inject(ControlIdService).generateId('checkbox-group');
	protected readonly descriptionId = `${this.groupId}-description`;
	protected readonly errorId = `${this.groupId}-error`;

	private readonly formDisabled = signal(false);
	private readonly value = signal<string[] | null>(null);

	protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

	protected readonly isInvalid = computed(() => !this.isDisabled() && this.error().trim().length > 0);

	protected readonly describedBy = computed(() => {
		const ids: string[] = [];

		if (this.description()) {
			ids.push(this.descriptionId);
		}

		if (this.isInvalid()) {
			ids.push(this.errorId);
		}

		return ids.join(' ') || null;
	});

	protected readonly selectedValues = computed(
		() =>
			this.value() ??
			this.checkboxes()
				.filter((checkbox) => checkbox.checked)
				.map((checkbox) => checkbox.value)
	);

	protected readonly selectableCheckboxes = computed(() => this.checkboxes().filter((checkbox) => !checkbox.disabled));

	protected readonly selectedCount = computed(() => {
		const selected = new Set(this.selectedValues());

		return this.selectableCheckboxes().filter((checkbox) => selected.has(checkbox.value)).length;
	});

	protected readonly allSelected = computed(() => {
		const count = this.selectableCheckboxes().length;

		return count > 0 && this.selectedCount() === count;
	});

	protected readonly partiallySelected = computed(() => this.selectedCount() > 0 && !this.allSelected());

	protected readonly selectAllDisabled = computed(() => this.isDisabled() || this.selectableCheckboxes().length === 0);

	private propagateChange: (value: string[]) => void = () => undefined;
	private propagateTouch: () => void = () => undefined;

	/**
	 * Updates the selected values from Angular forms.
	 * @param value The selected checkbox values.
	 */
	public writeValue(value: string[] | null | undefined): void {
		this.value.set(value ? [...value] : []);
	}

	/**
	 * Registers the Angular forms change callback.
	 * @param fn The change callback.
	 */
	public registerOnChange(fn: (value: string[]) => void): void {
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

	protected onCheckChange(checked: boolean, checkbox: CheckboxConfig): void {
		if (this.isDisabled() || checkbox.disabled) {
			return;
		}

		const currentValue = this.selectedValues();

		if (currentValue.includes(checkbox.value) === checked) {
			return;
		}

		const nextValue = checked ? [...currentValue, checkbox.value] : currentValue.filter((value) => value !== checkbox.value);

		this.value.set(nextValue);
		this.propagateChange([...nextValue]);

		this.changeCheckbox.emit({
			...checkbox,
			checked
		});
	}

	protected onSelectAllChange(checked: boolean): void {
		if (this.selectAllDisabled()) {
			return;
		}

		const selected = new Set(this.selectedValues());

		const changedCheckboxes = this.selectableCheckboxes().filter((checkbox) => selected.has(checkbox.value) !== checked);

		if (changedCheckboxes.length === 0) {
			return;
		}

		for (const checkbox of changedCheckboxes) {
			if (checked) {
				selected.add(checkbox.value);
			} else {
				selected.delete(checkbox.value);
			}
		}

		const nextValue = [...selected];

		this.value.set(nextValue);
		this.propagateChange([...nextValue]);

		for (const checkbox of changedCheckboxes) {
			this.changeCheckbox.emit({
				...checkbox,
				checked
			});
		}
	}

	protected onBlur(): void {
		this.propagateTouch();
	}
}
