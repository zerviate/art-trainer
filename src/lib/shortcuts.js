/**
 * Keyboard shortcuts. `shortcutFor` maps a keydown event to an action name,
 * or null when the key should keep its normal behaviour.
 */

/** @typedef {'previous' | 'next' | 'random' | 'toggleTimer' | 'flip' | 'greyscale'} ShortcutAction */

/** @type {Record<string, ShortcutAction>} */
const KEY_ACTIONS = {
	ArrowLeft: 'previous',
	ArrowRight: 'next',
	' ': 'random',
	t: 'toggleTimer',
	f: 'flip',
	g: 'greyscale'
};

/** Shown in the UI; kept next to the key map so they can't drift apart. */
export const SHORTCUT_HINTS = [
	{ keys: '← →', label: 'previous / next' },
	{ keys: 'Space', label: 'random' },
	{ keys: 'T', label: 'pause timer' },
	{ keys: 'F', label: 'flip' },
	{ keys: 'G', label: 'greyscale' }
];

/** Elements where keys type or choose something, so shortcuts must not fire. */
const TEXT_ENTRY_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

/**
 * The parts of a KeyboardEvent this reads; a real KeyboardEvent fits.
 * @typedef {object} KeyLike
 * @property {string} key
 * @property {boolean} [ctrlKey]
 * @property {boolean} [metaKey]
 * @property {boolean} [altKey]
 * @property {boolean} [repeat]
 * @property {{ tagName?: string, isContentEditable?: boolean } | EventTarget | null} [target]
 */

/**
 * @param {KeyLike} event
 * @returns {ShortcutAction | null}
 */
export function shortcutFor(event) {
	if (event.ctrlKey || event.metaKey || event.altKey) return null;

	const target = /** @type {{ tagName?: string, isContentEditable?: boolean } | null} */ (
		event.target ?? null
	);
	if (target && (TEXT_ENTRY_TAGS.has(target.tagName ?? '') || target.isContentEditable)) {
		return null;
	}

	const action = KEY_ACTIONS[event.key.length === 1 ? event.key.toLowerCase() : event.key];
	if (!action) return null;

	// Holding an arrow key may step through images; toggles should not flicker.
	if (event.repeat && action !== 'previous' && action !== 'next') return null;

	return action;
}
