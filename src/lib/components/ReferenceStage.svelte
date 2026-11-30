<script>
	/**
	 * @typedef {object} Props
	 * @property {string} src Object URL of the image, or '' when nothing is loaded.
	 * @property {string} alt
	 */

	/** @type {Props} */
	let { src, alt } = $props();
</script>

<section class="stage" aria-label="Reference image">
	{#if src}
		<!-- Fills the stage; object-fit letterboxes the image and scales small ones up. -->
		<img {src} {alt} />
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
