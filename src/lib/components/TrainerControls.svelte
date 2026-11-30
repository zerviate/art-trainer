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

<!--
  `display: contents` lets the title and buttons sit directly in the header bar's
  single row (see .status-card in +page.svelte), alongside the tools and status.
-->
<div class="status-main">
	<div class="title-block">
		<h1 id="page-title">Art Trainer</h1>
		<ThemeToggle />
	</div>

	<div class="controls" role="group" aria-label="Trainer controls">
		<button class="btn btn-primary" type="button" onclick={selectFolder} disabled={scanning}>
			{scanning ? 'Scanning' : 'Select folder'}
		</button>
		<button
			class="btn"
			type="button"
			onclick={onPrevious}
			disabled={scanning || !canPrevious}
			aria-keyshortcuts="ArrowLeft"
			title="Previous image (←)"
		>
			Previous
		</button>
		<button
			class="btn"
			type="button"
			onclick={onRandom}
			disabled={scanning || !canNext}
			aria-keyshortcuts="Space"
			title="Random image (Space)"
		>
			Random
		</button>
		<button
			class="btn"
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
		display: contents;
	}

	.title-block {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 0 6px 0 4px;
	}

	h1 {
		margin: 0;
		font-size: 15px;
		font-weight: 700;
		letter-spacing: -0.03em;
		white-space: nowrap;
	}

	.controls {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
		gap: 4px;
	}

	.folder-input {
		position: fixed;
		inline-size: 1px;
		block-size: 1px;
		opacity: 0;
		pointer-events: none;
	}

	@media (max-width: 760px) {
		.title-block {
			flex: 1 1 auto;
		}

		.controls {
			flex: 1 1 100%;
		}

		.controls .btn {
			flex: 1 1 auto;
		}
	}
</style>
