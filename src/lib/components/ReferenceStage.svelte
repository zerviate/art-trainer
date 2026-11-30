<script>
	/**
	 * @typedef {object} Props
	 * @property {string} src Object URL of the image, or '' when nothing is loaded.
	 * @property {string} alt
	 * @property {() => void} [onError] Called when the browser can't decode the image.
	 * @property {boolean} [flipped] Mirror horizontally.
	 * @property {boolean} [greyscale]
	 * @property {number | null} [progress] Timer time left as a fraction 0–1, or null to hide the bar.
	 */

	/** @type {Props} */
	let { src, alt, onError, flipped = false, greyscale = false, progress = null } = $props();

	/** The src that failed to decode, so a new src clears the error. */
	let failedSrc = $state('');
	let failed = $derived(src !== '' && src === failedSrc);

	function handleError() {
		failedSrc = src;
		onError?.();
	}
</script>

<section class="stage" aria-label="Reference image">
	{#if progress !== null}
		<div class="progress" aria-hidden="true">
			<div class="progress-fill" style:transform="scaleX({progress})"></div>
		</div>
	{/if}
	{#if failed}
		<div class="empty-state">
			<h2>Can't display this file</h2>
			<p>It may be damaged or in a format this browser can't show. Use Next to continue.</p>
		</div>
	{:else if src}
		<!-- Fills the stage; object-fit letterboxes the image and scales small ones up. -->
		<img {src} {alt} class:flipped class:greyscale onerror={handleError} />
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
		border-radius: 7px;
		background: var(--stage);
	}

	img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: center;
	}

	img.flipped {
		transform: scaleX(-1);
	}

	img.greyscale {
		filter: grayscale(1);
	}

	.progress {
		position: absolute;
		inset: 0 0 auto;
		z-index: 1;
		height: 2px;
		background: var(--line);
	}

	.progress-fill {
		height: 100%;
		background: var(--ink);
		transform-origin: left;
	}

	.empty-state {
		height: 100%;
		padding: 16px;
		display: grid;
		place-content: center;
		text-align: center;
		color: var(--soft);
	}

	h2 {
		margin: 0 0 4px;
		color: var(--ink);
		font-size: 15px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	p {
		margin: 0;
	}
</style>
