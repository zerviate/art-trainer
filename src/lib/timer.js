/**
 * Pose timer. Pure functions over an immutable state, driven by timestamps
 * (`now` in milliseconds) rather than by counting ticks, so the remaining time
 * stays correct even when the browser throttles timers in background tabs.
 */

/** Durations offered in the UI, in seconds. 0 means the timer is off. */
export const TIMER_OPTIONS = [
	{ seconds: 0, label: 'Off' },
	{ seconds: 30, label: '30s' },
	{ seconds: 60, label: '1m' },
	{ seconds: 120, label: '2m' },
	{ seconds: 300, label: '5m' },
	{ seconds: 600, label: '10m' }
];

/**
 * @typedef {object} TimerState
 * @property {number} durationMs 0 when the timer is off.
 * @property {boolean} running
 * @property {number} startedAt Timestamp the current running stretch began (only meaningful while running).
 * @property {number} elapsedBefore Time already used before the current running stretch.
 */

/**
 * A stopped timer with the full duration remaining.
 * @param {number} durationMs
 * @returns {TimerState}
 */
export function createTimer(durationMs) {
	return { durationMs: Math.max(0, durationMs), running: false, startedAt: 0, elapsedBefore: 0 };
}

/** @param {TimerState} timer */
export function isEnabled(timer) {
	return timer.durationMs > 0;
}

/**
 * @param {TimerState} timer
 * @param {number} now
 */
function elapsed(timer, now) {
	return timer.elapsedBefore + (timer.running ? Math.max(0, now - timer.startedAt) : 0);
}

/**
 * @param {TimerState} timer
 * @param {number} now
 * @returns {number} Milliseconds left, never below 0.
 */
export function remainingMs(timer, now) {
	return Math.max(0, timer.durationMs - elapsed(timer, now));
}

/**
 * @param {TimerState} timer
 * @param {number} now
 */
export function isExpired(timer, now) {
	return isEnabled(timer) && timer.running && remainingMs(timer, now) === 0;
}

/**
 * Starts the countdown from the full duration.
 * @param {TimerState} timer
 * @param {number} now
 * @returns {TimerState}
 */
export function start(timer, now) {
	if (!isEnabled(timer)) return timer;
	return { ...timer, running: true, startedAt: now, elapsedBefore: 0 };
}

/**
 * Back to the full duration, keeping the running/paused state. Used when the
 * image changes, so every pose gets the whole time.
 * @param {TimerState} timer
 * @param {number} now
 * @returns {TimerState}
 */
export function reset(timer, now) {
	return { ...timer, startedAt: now, elapsedBefore: 0 };
}

/**
 * @param {TimerState} timer
 * @param {number} now
 * @returns {TimerState}
 */
export function pause(timer, now) {
	if (!timer.running) return timer;
	return { ...timer, running: false, elapsedBefore: elapsed(timer, now) };
}

/**
 * @param {TimerState} timer
 * @param {number} now
 * @returns {TimerState}
 */
export function resume(timer, now) {
	if (timer.running || !isEnabled(timer)) return timer;
	return { ...timer, running: true, startedAt: now };
}

/**
 * Formats milliseconds as m:ss, rounding up so the display reaches 0:00
 * exactly when the timer expires.
 * @param {number} ms
 */
export function formatRemaining(ms) {
	const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;
	return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
