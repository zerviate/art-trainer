import { describe, expect, it } from 'vitest';
import { shortcutFor } from './shortcuts.js';

/**
 * @param {string} key
 * @param {object} [extra]
 */
const keydown = (key, extra = {}) => ({ key, target: { tagName: 'BODY' }, ...extra });

describe('shortcutFor', () => {
	it('maps the navigation and tool keys', () => {
		expect(shortcutFor(keydown('ArrowLeft'))).toBe('previous');
		expect(shortcutFor(keydown('ArrowRight'))).toBe('next');
		expect(shortcutFor(keydown(' '))).toBe('random');
		expect(shortcutFor(keydown('t'))).toBe('toggleTimer');
		expect(shortcutFor(keydown('f'))).toBe('flip');
		expect(shortcutFor(keydown('g'))).toBe('greyscale');
	});

	it('accepts upper-case letters (Caps Lock or Shift)', () => {
		expect(shortcutFor(keydown('F'))).toBe('flip');
		expect(shortcutFor(keydown('G', { shiftKey: true }))).toBe('greyscale');
	});

	it('ignores other keys', () => {
		for (const key of ['ArrowUp', 'Enter', 'Escape', 'x', 'Tab']) {
			expect(shortcutFor(keydown(key))).toBeNull();
		}
	});

	it('ignores browser and system shortcuts with modifiers', () => {
		expect(shortcutFor(keydown('f', { ctrlKey: true }))).toBeNull();
		expect(shortcutFor(keydown('ArrowLeft', { altKey: true }))).toBeNull();
		expect(shortcutFor(keydown('g', { metaKey: true }))).toBeNull();
	});

	it('leaves keys alone in form fields, such as the timer select', () => {
		expect(shortcutFor(keydown('ArrowRight', { target: { tagName: 'SELECT' } }))).toBeNull();
		expect(shortcutFor(keydown(' ', { target: { tagName: 'INPUT' } }))).toBeNull();
		expect(
			shortcutFor(keydown('f', { target: { tagName: 'DIV', isContentEditable: true } }))
		).toBeNull();
	});

	it('still works while a button has focus', () => {
		expect(shortcutFor(keydown(' ', { target: { tagName: 'BUTTON' } }))).toBe('random');
	});

	it('repeats arrows when held, but not toggles', () => {
		expect(shortcutFor(keydown('ArrowRight', { repeat: true }))).toBe('next');
		expect(shortcutFor(keydown('f', { repeat: true }))).toBeNull();
		expect(shortcutFor(keydown(' ', { repeat: true }))).toBeNull();
	});
});
