<script>
	import { SHORTCUT_HINTS } from '#lib/shortcuts.js';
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

<div class="tools">
	<div class="group timer" role="group" aria-label="Pose timer">
		<label for="timer-select">timer</label>
		<select id="timer-select" value={timerSeconds} onchange={handleTimerChange}>
			{#each TIMER_OPTIONS as option (option.seconds)}
				<option value={option.seconds}>{option.label}</option>
			{/each}
		</select>
		{#if timerOn}
			<button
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
			type="button"
			onclick={onToggleFlip}
			aria-pressed={flipped}
			aria-keyshortcuts="F"
			title="Mirror the image horizontally (F)"
		>
			Flip
		</button>
		<button
			type="button"
			onclick={onToggleGreyscale}
			aria-pressed={greyscale}
			aria-keyshortcuts="G"
			title="Show the image in greyscale (G)"
		>
			Greyscale
		</button>
	</div>

	<ul class="hints" aria-label="Keyboard shortcuts">
		{#each SHORTCUT_HINTS as hint (hint.keys)}
			<li><kbd>{hint.keys}</kbd> {hint.label}</li>
		{/each}
	</ul>
</div>

<style>
	.tools {
		min-width: 0;
		padding-top: 0.45rem;
		border-top: 1px solid var(--border);
		display: flex;
		align-items: center;
		gap: 0.5rem 0.9rem;
		flex-wrap: wrap;
	}

	.group {
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	label {
		color: var(--muted);
		font-size: 0.72rem;
		text-transform: lowercase;
	}

	select,
	button {
		min-height: 2rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		padding: 0 0.65rem;
		color: var(--fg);
		background: var(--surface-raised);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	select:hover,
	button:hover:not(:disabled) {
		border-color: var(--accent);
		background: var(--surface-hover);
	}

	select:focus-visible,
	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	button:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	button[aria-pressed='true'] {
		border-color: color-mix(in srgb, var(--accent) 55%, var(--border));
		background: var(--primary-bg);
		color: var(--accent);
	}

	.countdown {
		min-width: 3.2rem;
		font-size: 1rem;
		font-weight: 650;
		font-variant-numeric: tabular-nums;
	}

	.countdown.paused {
		color: var(--muted);
	}

	.hints {
		margin: 0 0 0 auto;
		padding: 0;
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.75rem;
		color: var(--muted);
		font-size: 0.72rem;
	}

	kbd {
		padding: 0 0.3rem;
		border: 1px solid var(--border);
		border-radius: 0.3rem;
		background: var(--surface-raised);
		color: var(--fg);
		font: inherit;
		/* Arrow glyphs are tiny at the hint size. */
		font-size: 0.85rem;
		line-height: 1.2;
	}

	/* No physical keyboard expected on touch devices. */
	@media (hover: none) {
		.hints {
			display: none;
		}
	}

	@media (max-width: 760px) {
		.hints {
			margin-left: 0;
		}
	}
</style>
