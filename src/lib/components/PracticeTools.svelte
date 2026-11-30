<script>
	import { TIMER_OPTIONS } from '#lib/timer.js';

	/**
	 * @typedef {object} Props
	 * @property {boolean} active Images are loaded, so the timer can run.
	 * @property {number} timerSeconds Selected duration, 0 when off.
	 * @property {boolean} timerRunning
	 * @property {string} remaining Countdown text, e.g. "1:23".
	 * @property {boolean} flipped
	 * @property {boolean} greyscale
	 * @property {(seconds: number) => void} onTimerChange
	 * @property {() => void} onToggleTimer
	 * @property {() => void} onToggleFlip
	 * @property {() => void} onToggleGreyscale
	 */

	/** @type {Props} */
	let {
		active,
		timerSeconds,
		timerRunning,
		remaining,
		flipped,
		greyscale,
		onTimerChange,
		onToggleTimer,
		onToggleFlip,
		onToggleGreyscale
	} = $props();

	let timerOn = $derived(timerSeconds > 0);

	/** @param {Event & { currentTarget: HTMLSelectElement }} event */
	function handleTimerChange(event) {
		onTimerChange(Number(event.currentTarget.value));
	}
</script>

<!-- `display: contents`: the groups sit directly in the header bar's row. -->
<div class="tools">
	<div class="group" role="group" aria-label="Pose timer">
		<label for="timer-select">timer</label>
		<select id="timer-select" class="btn" value={timerSeconds} onchange={handleTimerChange}>
			{#each TIMER_OPTIONS as option (option.seconds)}
				<option value={option.seconds}>{option.label}</option>
			{/each}
		</select>
		{#if timerOn}
			<button
				class="btn"
				type="button"
				onclick={onToggleTimer}
				disabled={!active}
				aria-keyshortcuts="T"
				title="Pause or resume the timer (T)"
			>
				{timerRunning ? 'Pause' : 'Resume'}
			</button>
			<span class="countdown" class:paused={!timerRunning} role="timer" aria-live="off">
				{active ? remaining : '–:––'}
			</span>
		{/if}
	</div>

	<div class="group" role="group" aria-label="Study aids">
		<button
			class="btn"
			type="button"
			onclick={onToggleFlip}
			aria-pressed={flipped}
			aria-keyshortcuts="F"
			title="Mirror the image horizontally (F)"
		>
			Flip
		</button>
		<button
			class="btn"
			type="button"
			onclick={onToggleGreyscale}
			aria-pressed={greyscale}
			aria-keyshortcuts="G"
			title="Show the image in greyscale (G)"
		>
			Greyscale
		</button>
	</div>
</div>

<style>
	.tools {
		display: contents;
	}

	.group {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 4px;
		margin-left: 4px;
		padding-left: 8px;
		border-left: 1px solid var(--line);
	}

	label {
		color: var(--soft);
		font-size: 11px;
	}

	select {
		padding-right: 6px;
	}

	.countdown {
		min-width: 2.6rem;
		font-size: 14px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.countdown.paused {
		color: var(--soft);
	}

	@media (max-width: 760px) {
		.group {
			margin-left: 0;
			padding-left: 4px;
			border-left: 0;
		}
	}
</style>
