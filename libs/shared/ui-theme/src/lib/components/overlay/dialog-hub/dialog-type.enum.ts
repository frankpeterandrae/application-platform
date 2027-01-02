/*
 * Copyright (c) 2027. Frank-Peter Andrä
 * All rights reserved.
 */

/**
 * Defines the purpose and default behavior of a dialog.
 */
export enum DialogType {
	INFO = 'info',
	SUCCESS = 'success',
	WARNING = 'warning',
	ERROR = 'error',
	CONFIRM = 'confirm',
	FORM = 'form'
}

/**
 * Determines how a dialog completes its confirmation process.
 */
export enum DialogConfirmStrategy {
	AUTOMATIC = 'automatic',
	CONTROLLED = 'controlled'
}
