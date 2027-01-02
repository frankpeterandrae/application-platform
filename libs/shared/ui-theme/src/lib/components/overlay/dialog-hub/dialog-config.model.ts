/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import type { TemplateRef, Type } from '@angular/core';

import type { DialogActions, DialogText } from './dialog-action.model';
import type { DialogConfirmStrategy, DialogType } from './dialog-type.enum';

/**
 * Provides the configured dialog data to a custom content template.
 */
export interface DialogTemplateContext<TData = undefined> {
	readonly $implicit: TData | undefined;
	readonly data: TData | undefined;
}

/**
 * Defines the supported content variants of a dialog.
 */
export type DialogContent<TData = undefined> = DialogText | Type<unknown> | TemplateRef<DialogTemplateContext<TData>>;

/**
 * Defines the shared configuration of all dialog types.
 */
interface DialogOptions<TData> {
	readonly title: DialogText;
	readonly content?: DialogContent<TData>;
	readonly data?: TData;

	readonly showCloseButton?: boolean;
	readonly closeOnEscape?: boolean;
	readonly closeOnBackdrop?: boolean;

	readonly width?: string;
	readonly maxWidth?: string;
	readonly maxHeight?: string;
}

/**
 * Configures dialogs that close immediately after successful validation.
 */
type AutomaticDialog<TResult> = {
	readonly actions?: DialogActions<TResult> & {
		readonly onConfirm?: never;
	};
} & (
	| {
			readonly type: Exclude<DialogType, DialogType.FORM>;
			readonly confirmStrategy?: DialogConfirmStrategy.AUTOMATIC;
	  }
	| {
			readonly type: DialogType.FORM;
			readonly confirmStrategy: DialogConfirmStrategy.AUTOMATIC;
	  }
);

/**
 * Configures dialogs that require a successful confirmation callback.
 */
type ControlledDialog<TResult> = {
	readonly actions: DialogActions<TResult> & Required<Pick<DialogActions<TResult>, 'onConfirm'>>;
} & (
	| {
			readonly type: DialogType.FORM;
			readonly confirmStrategy?: DialogConfirmStrategy.CONTROLLED;
	  }
	| {
			readonly type: Exclude<DialogType, DialogType.FORM>;
			readonly confirmStrategy: DialogConfirmStrategy.CONTROLLED;
	  }
);

/**
 * Defines a dialog configuration with typed input and result data.
 */
export type DialogConfig<TData = undefined, TResult = void> = DialogOptions<TData> & (AutomaticDialog<TResult> | ControlledDialog<TResult>);
