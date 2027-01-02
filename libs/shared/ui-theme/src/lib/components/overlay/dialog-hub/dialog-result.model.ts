/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

/**
 * Represents the final action of a dialog.
 */
export enum DialogAction {
	CONFIRM = 'confirm',
	CANCEL = 'cancel'
}

/**
 * Identifies the interaction that closed a dialog.
 */
export enum DialogCloseReason {
	BUTTON = 'button',
	ESCAPE = 'escape',
	BACKDROP = 'backdrop',
	PROGRAMMATIC = 'programmatic'
}

/**
 * Represents the final result of a dialog.
 */
export type DialogResult<TResult = void> =
	| {
			readonly action: DialogAction.CONFIRM;
			readonly reason: DialogCloseReason.BUTTON | DialogCloseReason.PROGRAMMATIC;
			readonly data: TResult;
	  }
	| {
			readonly action: DialogAction.CANCEL;
			readonly reason: DialogCloseReason;
	  };
