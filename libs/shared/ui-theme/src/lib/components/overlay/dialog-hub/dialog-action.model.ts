/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

import type { Signal } from '@angular/core';
import type { Observable } from 'rxjs';

import type { ButtonColorDefinition, IconDefinition } from '../../../enums';

/**
 * Supports static and reactive dialog text.
 */
export type DialogText = string | Signal<string>;

/**
 * Configures the appearance and availability of a dialog button.
 */
export interface DialogButton {
	readonly label?: DialogText;
	readonly color?: ButtonColorDefinition;
	readonly icon?: IconDefinition;
	readonly disabled?: boolean | Signal<boolean>;
}

/**
 * Defines an additional dialog action with access to the current result data.
 */
export interface DialogCustomAction<TResult = void> extends DialogButton {
	readonly id: string;
	readonly label: DialogText;
	readonly callback: (data: TResult) => void;
}

/**
 * Configures the actions displayed in the dialog footer.
 */
export interface DialogActions<TResult = void> {
	readonly confirm?: DialogButton;
	readonly cancel?: boolean | DialogButton;
	readonly additional?: readonly DialogCustomAction<TResult>[];

	/**
	 * Processes a controlled confirmation.
	 * Returning true completes the dialog successfully.
	 */
	readonly onConfirm?: (result: TResult) => Observable<boolean>;
}
