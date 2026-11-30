import { describe, expect, it } from 'vitest';
import {
	canGoNext,
	canGoPrevious,
	createNavigator,
	currentIndex,
	goNext,
	goPrevious,
	seenCount,
	showRandom
} from './navigator.js';

/**
 * Deterministic random source (mulberry32) so shuffles are repeatable.
 * @param {number} seed
 */
function seeded(seed) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * Applies `step` n times and returns every image index shown.
 * @param {import('./navigator.js').NavigatorState} state
 * @param {number} n
 * @param {(s: import('./navigator.js').NavigatorState) => import('./navigator.js').NavigatorState} step
 */
function run(state, n, step) {
	const shown = [];
	for (let i = 0; i < n; i += 1) {
		state = step(state);
		shown.push(currentIndex(state));
	}
	return { state, shown };
}

describe('history', () => {
	it('Previous after two Randoms returns to the first image', () => {
		const random = seeded(1);
		const first = showRandom(createNavigator(10), random);
		const second = showRandom(first, random);

		expect(currentIndex(goPrevious(second))).toBe(currentIndex(first));
	});

	it('Next after Previous returns to the second image', () => {
		const random = seeded(2);
		const second = showRandom(showRandom(createNavigator(10), random), random);

		expect(currentIndex(goNext(goPrevious(second), random))).toBe(currentIndex(second));
	});

	it('Previous walks the history in reverse order', () => {
		const random = seeded(3);
		let { state, shown } = run(createNavigator(20), 5, (s) => showRandom(s, random));

		const back = [];
		while (canGoPrevious(state)) {
			state = goPrevious(state);
			back.push(currentIndex(state));
		}

		expect(back).toEqual(shown.slice(0, -1).reverse());
	});

	it('Random after Previous drops the forward history', () => {
		const random = seeded(4);
		const three = run(createNavigator(10), 3, (s) => showRandom(s, random)).state;
		const branched = showRandom(goPrevious(three), random);

		expect(branched.history).toHaveLength(3);
		expect(branched.history.slice(0, 2)).toEqual(three.history.slice(0, 2));
		expect(branched.position).toBe(2);
	});

	it('Next at the end of the history shows a new image', () => {
		const random = seeded(5);
		const one = showRandom(createNavigator(10), random);
		const two = goNext(one, random);

		expect(two.history).toHaveLength(2);
		expect(currentIndex(two)).not.toBe(currentIndex(one));
	});

	it('Previous is unavailable at the start and a no-op there', () => {
		const one = showRandom(createNavigator(5), seeded(6));

		expect(canGoPrevious(one)).toBe(false);
		expect(goPrevious(one)).toBe(one);
	});
});

describe('shuffle', () => {
	it('shows every image once before any repeats', () => {
		const random = seeded(7);
		const { shown } = run(createNavigator(12), 12, (s) => showRandom(s, random));

		expect([...shown].sort((a, b) => a - b)).toEqual([...Array(12).keys()]);
	});

	it('never shows the same image twice in a row across reshuffles', () => {
		for (let seed = 0; seed < 50; seed += 1) {
			const random = seeded(seed);
			const { shown } = run(createNavigator(3), 30, (s) => showRandom(s, random));

			for (let i = 1; i < shown.length; i += 1) {
				expect(shown[i]).not.toBe(shown[i - 1]);
			}
		}
	});

	it('works with a single image', () => {
		const { shown } = run(createNavigator(1), 3, (s) => showRandom(s, seeded(8)));

		expect(shown).toEqual([0, 0, 0]);
	});

	it('does nothing for an empty library', () => {
		const empty = createNavigator(0);

		expect(showRandom(empty)).toBe(empty);
		expect(currentIndex(empty)).toBe(-1);
		expect(canGoNext(empty)).toBe(false);
	});

	it('does not mutate the previous state', () => {
		const one = showRandom(createNavigator(5), seeded(9));
		const snapshot = structuredClone(one);
		showRandom(one, seeded(10));

		expect(one).toEqual(snapshot);
	});
});

describe('seenCount', () => {
	it('counts distinct images, not navigation steps', () => {
		const random = seeded(11);
		let state = run(createNavigator(10), 3, (s) => showRandom(s, random)).state;
		state = goPrevious(goPrevious(state));
		state = goNext(goNext(state, random), random);

		expect(state.history).toHaveLength(3);
		expect(seenCount(state)).toBe(3);
	});
});
