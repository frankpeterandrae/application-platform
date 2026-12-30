/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { Component, effect, ElementRef, forwardRef, inject, input, output, untracked, viewChild } from '@angular/core';
import { type ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

import { ControlIdService } from '../control-id.service';
import { InputComponent } from '../input/input.component';

import type { RangeHandle, RangeInputMode, RangeInputOrientation, RangeInputValue } from './range-input.model';
import { RangeInputService } from './range-input.service';

/**
 * Numeric slider supporting single values and ranges.
 */
@Component({
	selector: 'theme-range-input',
	templateUrl: './range-input.component.html',
	styleUrl: './range-input.component.scss',
	imports: [InputComponent, FormsModule],
	providers: [
		RangeInputService,
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => RangeInputComponent),
			multi: true
		}
	]
})
export class RangeInputComponent implements ControlValueAccessor {
	public readonly mode = input<RangeInputMode>('single');

	public readonly orientation = input<RangeInputOrientation>('horizontal');

	public readonly min = input.required<number>();
	public readonly max = input.required<number>();
	public readonly step = input<number>(1);

	public readonly label = input<string>();
	public readonly fromLabel = input<string>();
	public readonly toLabel = input<string>();

	public readonly showInput = input(false);
	public readonly disabled = input(false);

	public readonly valueChange = output<RangeInputValue>();

	protected readonly range = inject(RangeInputService);
	private readonly baseId = inject(ControlIdService).generateId('range');

	public readonly value = this.range.value;

	private readonly sliderElement = viewChild<ElementRef<HTMLElement>>('slider');

	private readonly fromSlider = viewChild.required<ElementRef<HTMLInputElement>>('fromSlider');

	private readonly toSlider = viewChild<ElementRef<HTMLInputElement>>('toSlider');

	protected readonly gradientId = `${this.baseId}-gradient`;
	protected readonly glowId = `${this.baseId}-glow`;
	protected readonly clipId = `${this.baseId}-clip`;
	protected readonly fromInputId = `${this.baseId}-input-from`;
	protected readonly toInputId = `${this.baseId}-input-to`;

	private onChange: (value: RangeInputValue) => void = () => undefined;

	private onTouched: () => void = () => undefined;

	constructor() {
		this.range.initialize({
			mode: this.mode,
			orientation: this.orientation,
			min: this.min,
			max: this.max,
			step: this.step,
			label: this.label,
			fromLabel: this.fromLabel,
			toLabel: this.toLabel,
			disabled: this.disabled
		});

		this.observeSliderSize();
		this.observeConfiguration();
	}

	private observeSliderSize(): void {
		effect((onCleanup) => {
			const element = this.sliderElement()?.nativeElement;

			if (!element) {
				return;
			}

			this.range.sliderWidth.set(element.offsetWidth);

			if (typeof ResizeObserver === 'undefined') {
				return;
			}

			const observer = new ResizeObserver((entries) => {
				const entry = entries.at(0);

				if (entry) {
					this.range.sliderWidth.set(entry.contentRect.width);
				}
			});
			observer.observe(element);

			onCleanup(() => observer.disconnect());
		});
	}

	private observeConfiguration(): void {
		effect(() => {
			const disabled = this.range.isDisabled();
			const isRange = this.range.isRange();

			this.orientation();
			this.min();
			this.max();
			this.step();

			untracked(() => {
				this.cancelActivePointer();
				this.range.hoveredHandle.set(null);

				if (disabled || (!isRange && this.range.focusedHandle() === 'to')) {
					this.range.focusedHandle.set(null);
				}
			});
		});
	}

	/**
	 * Writes an external form value without emitting a change.
	 *
	 * @param value The value supplied by Angular Forms.
	 */
	public writeValue(value: RangeInputValue | null | undefined): void {
		this.range.writeValue(value);
	}

	/**
	 * Registers the callback for user-driven value changes.
	 *
	 * @param fn The change callback.
	 */
	public registerOnChange(fn: (value: RangeInputValue) => void): void {
		this.onChange = fn;
	}

	/**
	 * Registers the callback invoked when focus leaves the control.
	 *
	 * @param fn The touched callback.
	 */
	public registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	/**
	 * Updates the disabled state supplied by Angular Forms.
	 *
	 * @param disabled Whether the form control is disabled.
	 */
	public setDisabledState(disabled: boolean): void {
		this.range.setDisabledState(disabled);
	}

	protected onSliderChange(handle: RangeHandle, event: Event): void {
		const element = event.target as HTMLInputElement;

		this.emitChange(this.range.updateHandle(handle, element.valueAsNumber));

		element.value = String(this.getHandleValue(handle));
	}

	protected commitNumericInput(handle: RangeHandle, field: InputComponent): void {
		const element = field.inputElement().nativeElement;

		this.emitChange(this.range.updateHandle(handle, element.valueAsNumber));

		const value = this.getHandleValue(handle);

		field.writeValue(value);
		element.value = String(value);
	}

	protected onFocusOut(event: FocusEvent): void {
		const container = event.currentTarget as HTMLElement;
		const target = event.relatedTarget;

		if (target instanceof Node && container.contains(target)) {
			return;
		}

		this.onTouched();
	}

	protected onPointerDown(event: PointerEvent): void {
		if (!event.isPrimary || event.button !== 0) {
			return;
		}

		const slider = this.sliderElement()?.nativeElement;

		if (!slider) {
			return;
		}

		const point = this.range.getPointerPosition(event, slider.getBoundingClientRect());

		if (!this.range.beginPointerInteraction(event.pointerId, point)) {
			return;
		}

		slider.setPointerCapture(event.pointerId);

		this.focusActiveHandle();

		event.preventDefault();
	}

	protected onPointerMove(event: PointerEvent): void {
		const slider = this.sliderElement()?.nativeElement;

		if (!slider) {
			return;
		}

		const point = this.range.getPointerPosition(event, slider.getBoundingClientRect());

		const previousHandle = this.range.activeHandle();

		this.emitChange(this.range.movePointer(event.pointerId, point, event.pointerType));

		if (previousHandle !== this.range.activeHandle()) {
			this.focusActiveHandle();
		}
	}

	protected onPointerUp(event: PointerEvent): void {
		if (this.range.getActivePointerId() !== event.pointerId) {
			return;
		}

		try {
			const slider = this.sliderElement()?.nativeElement;

			if (!slider) {
				return;
			}

			const point = this.range.getPointerPosition(event, slider.getBoundingClientRect());

			this.emitChange(this.range.commitPointer(event.pointerId, point, event.pointerType));

			if (!this.range.isDisabled()) {
				const handle = this.range.activeHandle() ?? (this.range.fromValue() >= this.range.config().lastStep ? 'from' : 'to');

				this.focusHandle(handle);
			}

			if (event.pointerType === 'mouse') {
				this.range.updateHoveredHandle(point);
			} else {
				this.range.hoveredHandle.set(null);
			}
		} finally {
			this.cancelActivePointer();
		}
	}

	protected onPointerCancel(event: PointerEvent): void {
		if (this.range.getActivePointerId() !== event.pointerId) {
			return;
		}

		this.cancelActivePointer();
		this.range.hoveredHandle.set(null);
	}

	protected onPointerLeave(): void {
		this.range.hoveredHandle.set(null);
	}

	private cancelActivePointer(): void {
		const pointerId = this.range.getActivePointerId();

		if (pointerId === undefined) {
			return;
		}

		this.range.endPointerInteraction(pointerId);

		const slider = this.sliderElement()?.nativeElement;

		if (slider?.hasPointerCapture(pointerId)) {
			slider.releasePointerCapture(pointerId);
		}
	}

	private getHandleValue(handle: RangeHandle): number {
		return handle === 'from' ? this.range.fromValue() : this.range.toValue();
	}

	private focusActiveHandle(): void {
		const handle = this.range.activeHandle();

		if (handle) {
			this.focusHandle(handle);
		}
	}

	private focusHandle(handle: RangeHandle): void {
		const element = handle === 'from' ? this.fromSlider().nativeElement : this.toSlider()?.nativeElement;

		element?.focus({ preventScroll: true });
	}

	private emitChange(value: RangeInputValue | undefined): void {
		if (value === undefined) {
			return;
		}

		this.onChange(value);
		this.valueChange.emit(value);
	}
}
