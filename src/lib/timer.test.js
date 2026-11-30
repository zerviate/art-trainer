import { describe, expect, it } from 'vitest';
import {
	createTimer,
	formatRemaining,
	isEnabled,
	isExpired,
	pause,
	remainingMs,
	reset,
	resume,
	start
} from './timer.js';

const MINUTE = 60_000;

describe('timer', () => {
	it('counts down from the full duration once started', () => {
		const timer = start(createTimer(MINUTE), 1_000);

		expect(remainingMs(timer, 1_000)).toBe(MINUTE);
		expect(remainingMs(timer, 21_000)).toBe(40_000);
		expect(isExpired(timer, 21_000)).toBe(false);
	});

	it('expires at zero and never goes negative', () => {
		const timer = start(createTimer(30_000), 0);

		expect(isExpired(timer, 30_000)).toBe(true);
		expect(remainingMs(timer, 99_000)).toBe(0);
	});

	it('does not count while paused, and continues after resume', () => {
		let timer = start(createTimer(MINUTE), 0);
		timer = pause(timer, 10_000);

		expect(remainingMs(timer, 50_000)).toBe(50_000);
		expect(isExpired(timer, 999_000)).toBe(false);

		timer = resume(timer, 50_000);
		expect(remainingMs(timer, 60_000)).toBe(40_000);
	});

	it('reset gives the full duration again and keeps running or paused', () => {
		const running = reset(start(createTimer(MINUTE), 0), 45_000);
		expect(running.running).toBe(true);
		expect(remainingMs(running, 45_000)).toBe(MINUTE);

		const paused = reset(pause(start(createTimer(MINUTE), 0), 20_000), 30_000);
		expect(paused.running).toBe(false);
		expect(remainingMs(paused, 90_000)).toBe(MINUTE);
	});

	it('stays off when the duration is 0', () => {
		const off = createTimer(0);

		expect(isEnabled(off)).toBe(false);
		expect(start(off, 0)).toBe(off);
		expect(resume(off, 0)).toBe(off);
		expect(isExpired(start(off, 0), 10_000)).toBe(false);
	});

	it('does not mutate the previous state', () => {
		const timer = start(createTimer(MINUTE), 0);
		const snapshot = structuredClone(timer);
		pause(timer, 5_000);
		reset(timer, 5_000);

		expect(timer).toEqual(snapshot);
	});
});

describe('formatRemaining', () => {
	it('formats as m:ss and rounds partial seconds up', () => {
		expect(formatRemaining(600_000)).toBe('10:00');
		expect(formatRemaining(61_000)).toBe('1:01');
		expect(formatRemaining(59_001)).toBe('1:00');
		expect(formatRemaining(400)).toBe('0:01');
		expect(formatRemaining(0)).toBe('0:00');
		expect(formatRemaining(-5)).toBe('0:00');
	});
});
