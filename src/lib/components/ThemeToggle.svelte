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
		min-height: 1.7rem;
		border: 1px solid var(--border);
		border-radius: 0.45rem;
		padding: 0 0.55rem;
		color: var(--muted);
		background: transparent;
		font: inherit;
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
	}

	.theme-toggle:hover:not(:disabled) {
		border-color: var(--accent);
		color: var(--fg);
	}

	.theme-toggle:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.theme-toggle:disabled {
		visibility: hidden;
	}
</style>
