/*
 * Copyright (c) 2026. Frank-Peter Andrä
 * All rights reserved.
 */

import { computed, Injectable, signal } from '@angular/core';

import type {
	RangeHandle,
	RangeInputConfig,
	RangeInputContext,
	RangeInputMode,
	RangeInputValue,
	RangePoint,
	RangePointerInteraction,
	RangeValue
} from './range-input.model';

/**
 * Manages the state, geometry and interaction of a range input.
 */
@Injectable()
export class RangeInputService {
	private context!: RangeInputContext;

	private readonly modelValue = signal<RangeInputValue | null>(null);

	private readonly formDisabled = signal(false);

	public readonly sliderWidth = signal(0);

	public readonly hoveredHandle = signal<RangeHandle | null>(null);

	public readonly activeHandle = signal<RangeHandle | null>(null);

	public readonly focusedHandle = signal<RangeHandle | null>(null);

	public readonly thumbRadius = 12;
	public readonly baseline = 38;

	private readonly contourGap = 2;
	private readonly transitionRadius = 25;
	private readonly fadeDistance = 25;

	private readonly pointerHitRadius = 22;
	private readonly pointerMovementThreshold = 3;

	private pointerInteraction: RangePointerInteraction | null = null;

	public readonly isRange = computed(() => this.context.mode() === 'range');

	public readonly isVertical = computed(() => this.context.orientation() === 'vertical');

	public readonly isDisabled = computed(() => this.context.disabled() || this.formDisabled());

	public readonly config = computed(() => {
		this.validateRangeInputLabels(this.context.mode(), this.context.label(), this.context.fromLabel(), this.context.toLabel());

		return this.createRangeInputConfig(this.context.min(), this.context.max(), this.context.step());
	});

	public readonly highlightedHandle = computed(() => {
		if (this.isDisabled()) {
			return null;
		}

		return this.activeHandle() ?? this.hoveredHandle() ?? this.focusedHandle();
	});

	public readonly value = computed<RangeInputValue>(() => {
		const config = this.config();
		const value = this.modelValue();

		if (this.isRange()) {
			return this.normalizeRangeInputRange(
				typeof value === 'number'
					? {
							from: value,
							to: config.lastStep
						}
					: {
							from: value?.from ?? config.min,
							to: value?.to ?? config.lastStep
						},
				config
			);
		}

		return this.normalizeRangeInputValue(typeof value === 'number' ? value : (value?.from ?? config.min), config);
	});

	public readonly fromValue = computed(() => {
		const value = this.value();

		return typeof value === 'number' ? value : value.from;
	});

	public readonly toValue = computed(() => {
		const value = this.value();

		return typeof value === 'number' ? value : value.to;
	});

	public readonly trackPath = computed(() => this.createTrackPath());

	public readonly highContrastSelectionPath = computed(() =>
		this.createTrackPath(this.isRange() ? this.toPercentage(this.fromValue()) : 0, this.toPercentage(this.toValue()))
	);

	public readonly handleCenters = computed(() => {
		const values = this.isRange() ? [this.fromValue(), this.toValue()] : [this.fromValue()];

		const availableWidth = Math.max(0, this.sliderWidth() - 2 * this.thumbRadius);

		return values.map((value) => this.thumbRadius + (availableWidth * this.toPercentage(value)) / 100);
	});

	private readonly contourDistance = Math.sqrt(
		(this.thumbRadius + this.contourGap + this.transitionRadius) ** 2 - this.transitionRadius ** 2
	);

	public readonly gradientStops = computed(() => {
		const centers = this.handleCenters();
		const width = this.sliderWidth();
		const distance = this.contourDistance;

		if (width <= 0) {
			return [];
		}

		const first = centers[0];
		const last = centers.at(-1);

		const start = this.isRange() ? first - distance : 0;

		const end = last ? last + distance : distance;

		const offset = (x: number): number => Math.min(100, Math.max(0, (x / width) * 100));

		return [
			{
				offset: offset(start - this.fadeDistance),
				opacity: this.isRange() && start > this.thumbRadius ? 0 : 1
			},
			{
				offset: offset(start),
				opacity: 1
			},
			{
				offset: offset(end),
				opacity: 1
			},
			{
				offset: offset(end + this.fadeDistance),
				opacity: end >= width - this.thumbRadius ? 1 : 0
			}
		];
	});

	public readonly upperClipPath = computed(() => {
		const path = this.trackPath();

		if (!path) {
			return '';
		}

		return `${path}
    L ${this.sliderWidth() - this.thumbRadius} -40
    L ${this.thumbRadius} -40 Z`;
	});

	/**
	 * Initializes the service with the component's reactive configuration.
	 *
	 * @param context Reactive inputs for the mode, orientation, scale, labels and disabled state.
	 */
	public initialize(context: RangeInputContext): void {
		this.context = context;
	}

	/**
	 * Stores an externally supplied form value.
	 *
	 * @param value Single value or range. Pass `null` or `undefined` to reset to the minimum or the full selectable range.
	 */
	public writeValue(value: RangeInputValue | null | undefined): void {
		this.modelValue.set(value ?? null);
	}

	/**
	 * Updates the disabled state supplied by Angular Forms.
	 *
	 * @param disabled Whether Angular Forms disables the input independently of the component's disabled state.
	 */
	public setDisabledState(disabled: boolean): void {
		this.formDisabled.set(disabled);
	}

	/**
	 * Normalizes and updates a handle without allowing range boundaries to cross.
	 *
	 * @param handle Handle to update. Single mode supports only `from`.
	 * @param value Requested value before clamping and rounding to the nearest step.
	 * @returns The updated number or range, or `undefined` if the input is disabled, the value is non-finite,
	 * the handle is unavailable or the normalized value is unchanged.
	 */
	public updateHandle(handle: RangeHandle, value: number): RangeInputValue | undefined {
		if (this.isDisabled() || !Number.isFinite(value)) {
			return undefined;
		}

		if (handle === 'to' && !this.isRange()) {
			return undefined;
		}

		const normalized = this.normalizeRangeInputValue(value, this.config());

		if (!this.isRange()) {
			return this.updateValue(normalized);
		}

		const nextValue: RangeValue =
			handle === 'from'
				? {
						from: Math.min(normalized, this.toValue()),
						to: this.toValue()
					}
				: {
						from: this.fromValue(),
						to: Math.max(normalized, this.fromValue())
					};

		return this.updateValue(nextValue);
	}

	/**
	 * Converts viewport coordinates into logical slider coordinates.
	 *
	 * @param event Pointer event with viewport coordinates.
	 * @param rect Slider bounds in viewport coordinates.
	 * @returns The position in pixels. The x-axis runs right from the left edge or up from the bottom edge
	 * for vertical sliders. The y-axis runs down from the top edge or right from the left edge, respectively.
	 */
	public getPointerPosition(event: PointerEvent, rect: DOMRect): RangePoint {
		if (this.isVertical()) {
			return {
				x: rect.bottom - event.clientY,
				y: event.clientX - rect.left
			};
		}

		return {
			x: event.clientX - rect.left,
			y: event.clientY - rect.top
		};
	}

	/**
	 * Starts a pointer interaction and determines the initial handle.
	 *
	 * @param pointerId Identifier of the pointer that initiated the interaction.
	 * @param point Starting position in logical slider coordinates.
	 * @returns `true` if tracking started, or `false` if the input is disabled, another interaction is active
	 * or the track has no room for handle movement.
	 */
	public beginPointerInteraction(pointerId: number, point: RangePoint): boolean {
		if (this.isDisabled() || this.pointerInteraction !== null || this.sliderWidth() <= 2 * this.thumbRadius) {
			return false;
		}

		const handle = this.findNearestHandle(point.x);
		const center = this.getHandleCenter(handle);

		const hitsHandle = Math.hypot(point.x - center, point.y - this.baseline) <= this.pointerHitRadius;

		const overlapping = this.isRange() && this.fromValue() === this.toValue() && hitsHandle;

		this.pointerInteraction = {
			pointerId,
			startX: point.x,
			startY: point.y,
			offsetX: hitsHandle ? point.x - center : 0,
			handle: overlapping ? null : handle,
			gesture: 'pending'
		};

		this.activeHandle.set(this.pointerInteraction.handle);

		return true;
	}

	/**
	 * Processes pointer movement while preserving the selected handle.
	 *
	 * @param pointerId Identifier of the moving pointer.
	 * @param point Current position in logical slider coordinates.
	 * @param pointerType Device type used to detect mouse hover and distinguish touch drags from scrolling.
	 * @returns The updated number or range, or `undefined` if the movement is ignored, only updates hover
	 * or leaves the value unchanged. Touch movement updates the value only after a drag is recognized.
	 */
	public movePointer(pointerId: number, point: RangePoint, pointerType: string): RangeInputValue | undefined {
		if (this.isDisabled()) {
			return undefined;
		}

		const interaction = this.pointerInteraction;

		if (!interaction) {
			if (pointerType === 'mouse') {
				this.updateHoveredHandle(point);
			}

			return undefined;
		}

		if (interaction.pointerId !== pointerId) {
			return undefined;
		}

		if (pointerType === 'touch') {
			this.resolveGesture(interaction, point);

			if (interaction.gesture !== 'drag') {
				return undefined;
			}
		}

		return this.moveInteractionHandle(interaction, point);
	}

	private moveInteractionHandle(interaction: RangePointerInteraction, point: RangePoint): RangeInputValue | undefined {
		if (!interaction.handle) {
			const delta = point.x - interaction.startX;

			if (Math.abs(delta) < this.pointerMovementThreshold) {
				return undefined;
			}

			interaction.handle = delta < 0 ? 'from' : 'to';

			this.activeHandle.set(interaction.handle);
		}

		return this.updateHandleFromPosition(interaction.handle, point.x - interaction.offsetX);
	}

	/**
	 * Clears the state associated with the active pointer.
	 *
	 * @param pointerId Identifier of the pointer whose interaction should end.
	 * @returns `true` if tracking ended, or `false` if no interaction is active or the pointer ID differs.
	 */
	public endPointerInteraction(pointerId: number): boolean {
		if (this.pointerInteraction?.pointerId !== pointerId) {
			return false;
		}

		this.pointerInteraction = null;
		this.activeHandle.set(null);

		return true;
	}

	/**
	 * Returns the identifier of the currently tracked pointer.
	 *
	 * @returns The active pointer ID, or `undefined` if no pointer is being tracked.
	 */
	public getActivePointerId(): number | undefined {
		return this.pointerInteraction?.pointerId;
	}

	/**
	 * Updates the hovered handle using the logical pointer position.
	 *
	 * @param point Position in logical slider coordinates used to test whether the pointer is over a handle.
	 */
	public updateHoveredHandle(point: RangePoint): void {
		if (this.isDisabled()) {
			this.hoveredHandle.set(null);
			return;
		}

		const handle = this.findNearestHandle(point.x);
		const center = this.getHandleCenter(handle);

		const distance = Math.hypot(point.x - center, point.y - this.baseline);

		this.hoveredHandle.set(distance <= this.thumbRadius ? handle : null);
	}

	private getHandleCenter(handle: RangeHandle): number {
		return this.handleCenters()[handle === 'from' ? 0 : 1];
	}

	private findNearestHandle(x: number): RangeHandle {
		if (!this.isRange()) {
			return 'from';
		}

		const [fromCenter, toCenter] = this.handleCenters();

		const fromDistance = Math.abs(x - fromCenter);
		const toDistance = Math.abs(x - toCenter);

		if (fromDistance === toDistance) {
			return x < fromCenter ? 'from' : 'to';
		}

		return fromDistance < toDistance ? 'from' : 'to';
	}

	private updateHandleFromPosition(handle: RangeHandle, x: number): RangeInputValue | undefined {
		const availableWidth = this.sliderWidth() - 2 * this.thumbRadius;

		if (availableWidth <= 0) {
			return undefined;
		}

		const ratio = Math.min(1, Math.max(0, (x - this.thumbRadius) / availableWidth));

		const { min, max } = this.config();

		return this.updateHandle(handle, min + ratio * (max - min));
	}

	/**
	 * Commits the final pointer position unless the gesture was classified as scrolling.
	 *
	 * @param pointerId Identifier of the pointer being released.
	 * @param point Final position in logical slider coordinates.
	 * @param pointerType Device type used to detect touch scrolling. Defaults to `mouse`.
	 * @returns The updated number or range, or `undefined` if the input is disabled, the pointer is untracked,
	 * the gesture is scrolling or the final position leaves the value unchanged.
	 */
	public commitPointer(pointerId: number, point: RangePoint, pointerType = 'mouse'): RangeInputValue | undefined {
		const interaction = this.pointerInteraction;

		if (this.isDisabled() || interaction?.pointerId !== pointerId) {
			return undefined;
		}

		if (pointerType === 'touch') {
			this.resolveGesture(interaction, point);
		}

		if (interaction.gesture === 'scroll') {
			return undefined;
		}

		return this.moveInteractionHandle(interaction, point);
	}

	private updateValue(value: RangeInputValue): RangeInputValue | undefined {
		const current = this.value();

		if (this.valuesEqual(current, value)) {
			return undefined;
		}

		this.modelValue.set(value);

		return value;
	}

	private valuesEqual(first: RangeInputValue, second: RangeInputValue): boolean {
		if (typeof first === 'number' || typeof second === 'number') {
			return first === second;
		}

		return first.from === second.from && first.to === second.to;
	}

	private createRangeInputConfig(min: number, max: number, step: number): RangeInputConfig {
		if (!Number.isFinite(min) || !Number.isFinite(max)) {
			throw new RangeError('RangeInput: min and max must be finite numbers.');
		}

		if (min >= max) {
			throw new RangeError('RangeInput: max must be greater than min.');
		}

		if (!Number.isFinite(step) || step <= 0) {
			throw new RangeError('RangeInput: step must be a finite positive number.');
		}

		const range = max - min;

		if (!Number.isFinite(range)) {
			throw new RangeError('RangeInput: the scale range must be finite.');
		}

		if (step > range) {
			throw new RangeError('RangeInput: step must not exceed the scale range.');
		}

		const ratio = range / step;

		if (!Number.isFinite(ratio) || ratio > Number.MAX_SAFE_INTEGER || min + step === min || max - step === max) {
			throw new RangeError('RangeInput: step exceeds the supported numeric precision.');
		}

		const nearest = Math.round(ratio);

		const tolerance = Math.min(1e-7, Number.EPSILON * Math.max(1, ratio) * 4);

		const steps = Math.abs(ratio - nearest) <= tolerance ? nearest : Math.floor(ratio);

		const lastStep = Math.min(max, Math.max(min, this.roundStepValue(min, step, steps)));

		return {
			min,
			max,
			step,
			lastStep
		};
	}

	private validateRangeInputLabels(mode: RangeInputMode, label?: string, fromLabel?: string, toLabel?: string): void {
		if (mode === 'single' && !label?.trim()) {
			throw new Error('RangeInput: label is required in single mode.');
		}

		if (mode === 'range' && (!fromLabel?.trim() || !toLabel?.trim())) {
			throw new Error('RangeInput: fromLabel and toLabel are required in range mode.');
		}
	}

	private normalizeRangeInputValue(value: number, config: RangeInputConfig, fallback = config.min): number {
		const { min, step, lastStep } = config;

		let finiteValue = value;

		if (!Number.isFinite(finiteValue)) {
			finiteValue = Number.isFinite(fallback) ? fallback : min;
		}

		const clamped = Math.min(lastStep, Math.max(min, finiteValue));

		const steps = Math.round((clamped - min) / step);

		return Math.min(lastStep, Math.max(min, this.roundStepValue(min, step, steps)));
	}

	private normalizeRangeInputRange(value: RangeValue, config: RangeInputConfig): RangeValue {
		const from = this.normalizeRangeInputValue(value.from, config, config.min);

		const to = this.normalizeRangeInputValue(value.to, config, config.lastStep);

		return {
			from: Math.min(from, to),
			to: Math.max(from, to)
		};
	}

	private roundStepValue(min: number, step: number, steps: number): number {
		const precision = Math.min(100, Math.max(this.decimalPlaces(min), this.decimalPlaces(step)));

		const value = min + step * steps;

		return Number(value.toFixed(precision));
	}

	private decimalPlaces(value: number): number {
		const [coefficient, exponent = '0'] = value.toString().toLowerCase().split('e');

		const fractionLength = coefficient.split('.')[1]?.length ?? 0;

		return Math.max(0, fractionLength - Number(exponent));
	}

	private toPercentage(value: number): number {
		const { min, max } = this.config();

		return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
	}

	private createTrackPath(start = 0, end = 100): string {
		const width = this.sliderWidth();
		const availableWidth = width - 2 * this.thumbRadius;

		if (availableWidth <= 0) {
			return '';
		}

		const centers = this.handleCenters();

		const startX = this.thumbRadius + (availableWidth * start) / 100;

		const endX = this.thumbRadius + (availableWidth * end) / 100;

		const segments = Math.max(1, Math.ceil(endX - startX));

		const points: string[] = [];

		for (let index = 0; index <= segments; index++) {
			const x = startX + ((endX - startX) * index) / segments;

			const y = this.getTrackY(x, centers);

			points.push(`${index === 0 ? 'M' : 'L'} ${x} ${y}`);
		}

		return points.join(' ');
	}

	private getTrackY(x: number, centers: number[]): number {
		const radius = this.thumbRadius + this.contourGap;
		const transition = this.transitionRadius;
		const combinedRadius = radius + transition;

		const transitionDistance = this.contourDistance;

		const tangentDistance = (radius * transitionDistance) / combinedRadius;

		return Math.min(
			this.baseline,
			...centers.map((center) => {
				const distance = Math.abs(x - center);

				if (distance >= transitionDistance) {
					return this.baseline;
				}

				// Circular contour around the handle.
				if (distance <= tangentDistance) {
					return this.baseline - Math.sqrt(Math.max(0, radius ** 2 - distance ** 2));
				}

				// Tangential transition into the horizontal track.
				return this.baseline - transition + Math.sqrt(Math.max(0, transition ** 2 - (transitionDistance - distance) ** 2));
			})
		);
	}

	private resolveGesture(interaction: RangePointerInteraction, point: RangePoint): void {
		if (interaction.gesture !== 'pending') {
			return;
		}

		const deltaX = Math.abs(point.x - interaction.startX);

		const deltaY = Math.abs(point.y - interaction.startY);

		if (Math.max(deltaX, deltaY) < this.pointerMovementThreshold) {
			return;
		}

		interaction.gesture = deltaX >= deltaY ? 'drag' : 'scroll';
	}
}
