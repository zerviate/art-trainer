<script>
	import ThemeToggle from './ThemeToggle.svelte';

	/**
	 * @typedef {object} Props
	 * @property {boolean} scanning
	 * @property {boolean} canPrevious
	 * @property {boolean} canNext Also enables Random.
	 * @property {boolean} pickerBlocked The folder picker failed before; use the fallback input.
	 * @property {() => void} onPickDirectory Called when the File System Access picker is available.
	 * @property {(files: FileList) => void} onFilesSelected Called with the fallback input's files.
	 * @property {() => void} onPrevious
	 * @property {() => void} onRandom
	 * @property {() => void} onNext
	 */

	/** @type {Props} */
	let {
		scanning,
		canPrevious,
		canNext,
		pickerBlocked,
		onPickDirectory,
		onFilesSelected,
		onPrevious,
		onRandom,
		onNext
	} = $props();

	/** @type {HTMLInputElement | undefined} */
	let folderInput = $state();

	/** The File System Access picker isn't allowed inside frames, so use the fallback there. */
	function canUsePicker() {
		return !pickerBlocked && 'showDirectoryPicker' in window && window.self === window.top;
	}

	function selectFolder() {
		if (canUsePicker()) {
			onPickDirectory();
		} else {
			folderInput?.click();
		}
	}

	/** @param {Event & { currentTarget: HTMLInputElement }} event */
	function handleInputChange(event) {
		const input = event.currentTarget;
		const files = input.files;

		if (files?.length) onFilesSelected(files);
		input.value = '';
	}
</script>

<div class="status-main">
	<div class="title-block">
		<p class="label">local practice</p>
		<h1 id="page-title">Art Trainer</h1>
		<ThemeToggle />
	</div>

	<div class="controls" role="group" aria-label="Trainer controls">
		<button class="primary" type="button" onclick={selectFolder} disabled={scanning}>
			{scanning ? 'Scanning' : 'Select folder'}
		</button>
		<button
			type="button"
			onclick={onPrevious}
			disabled={scanning || !canPrevious}
			aria-keyshortcuts="ArrowLeft"
			title="Previous image (←)"
		>
			Previous
		</button>
		<button
			type="button"
			onclick={onRandom}
			disabled={scanning || !canNext}
			aria-keyshortcuts="Space"
			title="Random image (Space)"
		>
			Random
		</button>
		<button
			type="button"
			onclick={onNext}
			disabled={scanning || !canNext}
			aria-keyshortcuts="ArrowRight"
			title="Next image (→)"
		>
			Next
		</button>
	</div>

	<input
		bind:this={folderInput}
		class="folder-input"
		type="file"
		accept="image/*"
		multiple
		webkitdirectory
		aria-hidden="true"
		tabindex="-1"
		onchange={handleInputChange}
	/>
</div>

<style>
	.status-main {
		min-width: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.6rem;
	}

	.title-block {
		min-width: 0;
		display: flex;
		align-items: baseline;
		gap: 0.55rem;
	}

	.label {
		margin: 0;
		color: var(--muted);
		font-size: 0.72rem;
		line-height: 1.1;
		text-transform: lowercase;
	}

	h1 {
		margin: 0;
		font-size: 0.98rem;
		font-weight: 650;
		letter-spacing: -0.01em;
	}

	.controls {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 0.4rem;
		flex-wrap: wrap;
	}

	button {
		min-height: 2.15rem;
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		padding: 0 0.72rem;
		color: var(--fg);
		background: var(--surface-raised);
		font-weight: 600;
		cursor: pointer;
		transition:
			border-color 120ms ease,
			background-color 120ms ease,
			color 120ms ease,
			opacity 120ms ease;
	}

	button:hover:not(:disabled) {
		border-color: var(--accent);
		background: var(--surface-hover);
	}

	button:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	button:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 2px;
	}

	.primary {
		border-color: color-mix(in srgb, var(--accent) 55%, var(--border));
		background: var(--primary-bg);
		color: var(--accent);
		font-weight: 650;
	}

	.primary:hover:not(:disabled) {
		background: var(--primary-bg-hover);
	}

	.folder-input {
		position: fixed;
		inline-size: 1px;
		block-size: 1px;
		opacity: 0;
		pointer-events: none;
	}

	@media (max-width: 760px) {
		.status-main {
			align-items: stretch;
			flex-direction: column;
			gap: 0.45rem;
		}

		.controls {
			width: 100%;
			justify-content: stretch;
		}

		button {
			flex: 1 1 7rem;
		}
	}

	@media (max-width: 560px) {
		.title-block {
			justify-content: space-between;
		}

		button {
			flex-basis: calc(50% - 0.25rem);
		}
	}
</style>
