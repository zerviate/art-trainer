<script>
	import { onMount } from 'svelte';
	import { readTheme, saveTheme } from '#lib/preferences.js';

	/** @typedef {import('#lib/preferences.js').Theme} Theme */

	/** The theme on screen. Unknown until mounted, since prerendered HTML can't know it. */
	/** @type {Theme | null} */
	let theme = $state(null);

	onMount(() => {
		theme = readTheme() ?? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
	});

	function toggle() {
		const nextTheme = theme === 'light' ? 'dark' : 'light';
		document.documentElement.dataset.theme = nextTheme;
		saveTheme(nextTheme);
		theme = nextTheme;
	}
</script>

<button
	type="button"
	class="theme-toggle"
	onclick={toggle}
	disabled={theme === null}
	aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
	title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
>
	{theme === 'light' ? 'Dark' : 'Light'}
</button>

<style>
	.theme-toggle {
		min-height: 22px;
		padding: 0 7px;
		border: 1px solid var(--line);
		border-radius: 5px;
		background: transparent;
		color: var(--soft);
		font-size: 11px;
		font-weight: 500;
		cursor: pointer;
		transition:
			border-color 120ms ease,
			color 120ms ease;
	}

	.theme-toggle:hover:not(:disabled) {
		border-color: var(--soft);
		color: var(--ink);
	}

	.theme-toggle:focus-visible {
		outline: 2px solid var(--ink);
		outline-offset: 1px;
	}

	.theme-toggle:disabled {
		visibility: hidden;
	}
</style>
