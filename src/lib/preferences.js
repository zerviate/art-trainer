/**
 * Per-browser preferences in localStorage. Storage can be unavailable or throw
 * (private windows, blocked site data), so every access falls back quietly and
 * the app works the same, just without remembering.
 */

import { TIMER_OPTIONS } from './timer.js';

/** Keep in sync with static/theme-init.js, which applies the theme before first paint. */
export const THEME_KEY = 'art-trainer:theme';
export const TIMER_KEY = 'art-trainer:timer-seconds';

/** @typedef {'light' | 'dark'} Theme */

/** @typedef {Pick<Storage, 'getItem' | 'setItem'>} StorageLike */

/** @returns {StorageLike | null} */
function browserStorage() {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}

/**
 * @param {StorageLike | null} [storage]
 * @returns {Theme | null} The saved choice, or null to follow the system setting.
 */
export function readTheme(storage = browserStorage()) {
	try {
		const value = storage?.getItem(THEME_KEY);
		return value === 'light' || value === 'dark' ? value : null;
	} catch {
		return null;
	}
}

/**
 * @param {Theme} theme
 * @param {StorageLike | null} [storage]
 */
export function saveTheme(theme, storage = browserStorage()) {
	try {
		storage?.setItem(THEME_KEY, theme);
	} catch {
		// Not remembered; the theme still applies for this page view.
	}
}

/**
 * @param {StorageLike | null} [storage]
 * @returns {number} A valid timer option in seconds, 0 (off) by default.
 */
export function readTimerSeconds(storage = browserStorage()) {
	try {
		const value = Number(storage?.getItem(TIMER_KEY));
		return TIMER_OPTIONS.some((option) => option.seconds === value) ? value : 0;
	} catch {
		return 0;
	}
}

/**
 * @param {number} seconds
 * @param {StorageLike | null} [storage]
 */
export function saveTimerSeconds(seconds, storage = browserStorage()) {
	try {
		storage?.setItem(TIMER_KEY, String(seconds));
	} catch {
		// Not remembered.
	}
}
