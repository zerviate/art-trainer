/**
 * Viewing history for the reference trainer.
 *
 * Previous/Next move back and forward through the images actually shown, like
 * browser history. New images come from a shuffled queue, so every image in the
 * folder is shown once before any image repeats.
 *
 * All functions are pure: they return a new state and never mutate the old one,
 * so a Svelte `$state.raw` holding the state updates on reassignment.
 */

/**
 * @typedef {object} NavigatorState
 * @property {number} count Number of images in the library.
 * @property {number[]} history Image indices in the order they were shown.
 * @property {number} position Index into `history` of the image on screen, or -1.
 * @property {number[]} queue Images not yet drawn in the current shuffle cycle.
 * @property {Set<number>} seen Distinct images shown so far.
 */

/** @typedef {() => number} RandomSource Returns a number in [0, 1), like Math.random. */

/**
 * @param {number} count
 * @returns {NavigatorState}
 */
export function createNavigator(count) {
	return { count, history: [], position: -1, queue: [], seen: new Set() };
}

/**
 * @param {NavigatorState} state
 * @returns {number} The image index on screen, or -1 when nothing is shown.
 */
export function currentIndex(state) {
	return state.position >= 0 ? state.history[state.position] : -1;
}

/** @param {NavigatorState} state */
export function canGoPrevious(state) {
	return state.position > 0;
}

/** @param {NavigatorState} state */
export function canGoNext(state) {
	return state.count > 0;
}

/** @param {NavigatorState} state */
export function seenCount(state) {
	return state.seen.size;
}

/**
 * Fisher–Yates shuffle of 0..count-1.
 * @param {number} count
 * @param {RandomSource} random
 */
function shuffledIndices(count, random) {
	const indices = Array.from({ length: count }, (_, index) => index);

	for (let i = indices.length - 1; i > 0; i -= 1) {
		const j = Math.floor(random() * (i + 1));
		[indices[i], indices[j]] = [indices[j], indices[i]];
	}

	return indices;
}

/**
 * Shows a new image from the shuffle queue. Forward history is dropped, as in a
 * browser after navigating from a back-stepped page.
 * @param {NavigatorState} state
 * @param {RandomSource} [random]
 * @returns {NavigatorState}
 */
export function showRandom(state, random = Math.random) {
	if (state.count <= 0) return state;

	const current = currentIndex(state);
	let queue = state.queue.length ? [...state.queue] : shuffledIndices(state.count, random);

	// A fresh shuffle can start with the image already on screen; swap it away.
	const last = queue.length - 1;
	if (queue[last] === current && queue.length > 1) {
		[queue[0], queue[last]] = [queue[last], queue[0]];
	}

	const next = /** @type {number} */ (queue.pop());
	const history = [...state.history.slice(0, state.position + 1), next];
	const seen = new Set(state.seen).add(next);

	return { ...state, history, position: history.length - 1, queue, seen };
}

/**
 * Steps back to the previously shown image. No-op at the start of the history.
 * @param {NavigatorState} state
 * @returns {NavigatorState}
 */
export function goPrevious(state) {
	if (!canGoPrevious(state)) return state;

	return { ...state, position: state.position - 1 };
}

/**
 * Steps forward in the history, or shows a new image at the end of it.
 * @param {NavigatorState} state
 * @param {RandomSource} [random]
 * @returns {NavigatorState}
 */
export function goNext(state, random = Math.random) {
	if (state.position < state.history.length - 1) {
		return { ...state, position: state.position + 1 };
	}

	return showRandom(state, random);
}
