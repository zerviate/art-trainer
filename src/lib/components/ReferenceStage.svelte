<script>
	/**
	 * @typedef {object} Props
	 * @property {string} src Object URL of the image, or '' when nothing is loaded.
	 * @property {string} alt
	 * @property {() => void} [onError] Called when the browser can't decode the image.
	 */

	/** @type {Props} */
	let { src, alt, onError } = $props();

	/** The src that failed to decode, so a new src clears the error. */
	let failedSrc = $state('');
	let failed = $derived(src !== '' && src === failedSrc);

	function handleError() {
		failedSrc = src;
		onError?.();
	}
</script>

<section class="stage" aria-label="Reference image">
	{#if failed}
		<div class="empty-state">
			<h2>Can't display this file</h2>
			<p>It may be damaged or in a format this browser can't show. Use Next to continue.</p>
		</div>
	{:else if src}
		<!-- Fills the stage; object-fit letterboxes the image and scales small ones up. -->
		<img {src} {alt} onerror={handleError} />
	{:else}
		<div class="empty-state">
			<h2>No reference loaded</h2>
			<p>Select a folder to start.</p>
		</div>
	{/if}
</section>

<style>
	.stage {
		position: relative;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 0.6rem;
		background: var(--stage-bg);
	}

	img {
		position: absolute;
		inset: 0.35rem;
		display: block;
		width: calc(100% - 0.7rem);
		height: calc(100% - 0.7rem);
		object-fit: contain;
		object-position: center;
	}

	.empty-state {
		height: 100%;
		padding: 1rem;
		display: grid;
		place-content: center;
		text-align: center;
		color: var(--muted);
	}

	h2 {
		margin: 0 0 0.25rem;
		font-size: 1rem;
		font-weight: 600;
		color: var(--fg);
	}

	p {
		margin: 0;
	}
</style>
