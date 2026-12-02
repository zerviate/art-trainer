<script>
	import ThemeToggle from './ThemeToggle.svelte';

	/**
	 * @typedef {object} Props
	 * @property {boolean} scanning
	 * @property {boolean} pickerBlocked The folder picker failed before; use the fallback input.
	 * @property {() => void} onPickDirectory Called when the File System Access picker is available.
	 * @property {(files: FileList) => void} onFilesSelected Called with the fallback input's files.
	 */

	/** @type {Props} */
	let { scanning, pickerBlocked, onPickDirectory, onFilesSelected } = $props();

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
  `display: contents` lets the title and folder button sit directly in the header bar's
  single row (see .status-card in +page.svelte), alongside the tools and status.
  Previous / Random / Next live under the image (ImageNav).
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

	/* Narrow screens: the title takes the free space, so Select folder sits at the row's end. */
	@media (max-width: 760px) {
		.title-block {
			flex: 1 1 auto;
		}
	}
</style>
