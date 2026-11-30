import { describe, expect, it } from 'vitest';
import {
	readTheme,
	readTimerSeconds,
	saveTheme,
	saveTimerSeconds,
	THEME_KEY,
	TIMER_KEY
} from './preferences.js';

function memoryStorage() {
	/** @type {Map<string, string>} */
	const values = new Map();
	return {
		/** @param {string} key */
		getItem: (key) => values.get(key) ?? null,
		/** @param {string} key @param {string} value */
		setItem: (key, value) => void values.set(key, value)
	};
}

const throwingStorage = {
	getItem() {
		throw new DOMException('blocked', 'SecurityError');
	},
	setItem() {
		throw new DOMException('blocked', 'SecurityError');
	}
};

describe('theme preference', () => {
	it('round-trips light and dark', () => {
		const storage = memoryStorage();
		saveTheme('light', storage);
		expect(readTheme(storage)).toBe('light');
		saveTheme('dark', storage);
		expect(readTheme(storage)).toBe('dark');
	});

	it('returns null (follow the system) for missing or unknown values', () => {
		const storage = memoryStorage();
		expect(readTheme(storage)).toBeNull();
		storage.setItem(THEME_KEY, 'purple');
		expect(readTheme(storage)).toBeNull();
	});

	it('survives storage that throws or is missing', () => {
		expect(readTheme(throwingStorage)).toBeNull();
		expect(() => saveTheme('dark', throwingStorage)).not.toThrow();
		expect(readTheme(null)).toBeNull();
	});
});

describe('timer preference', () => {
	it('round-trips a valid option', () => {
		const storage = memoryStorage();
		saveTimerSeconds(120, storage);
		expect(readTimerSeconds(storage)).toBe(120);
	});

	it('falls back to off for missing, invalid or unsupported values', () => {
		const storage = memoryStorage();
		expect(readTimerSeconds(storage)).toBe(0);
		storage.setItem(TIMER_KEY, '45');
		expect(readTimerSeconds(storage)).toBe(0);
		storage.setItem(TIMER_KEY, 'abc');
		expect(readTimerSeconds(storage)).toBe(0);
	});

	it('survives storage that throws', () => {
		expect(readTimerSeconds(throwingStorage)).toBe(0);
		expect(() => saveTimerSeconds(60, throwingStorage)).not.toThrow();
	});
});
