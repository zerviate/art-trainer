<script>
	import { fitImage } from '#lib/fit.js';

	/**
	 * @typedef {object} Props
	 * @property {string} src Object URL of the image, or '' when nothing is loaded.
	 * @property {string} alt
	 * @property {() => void} [onError] Called when the browser can't decode the image.
	 * @property {boolean} [flipped] Mirror horizontally.
	 * @property {boolean} [greyscale]
	 * @property {number | null} [progress] Timer time left as a fraction 0–1, or null to hide the bar.
	 * @property {import('svelte').Snippet} [children] Controls shown centred under the image.
	 */

	/** @type {Props} */
	let {
		src,
		alt,
		onError,
		flipped = false,
		greyscale = false,
		progress = null,
		children
	} = $props();

	/** The src that failed to decode, so a new src clears the error. */
	let failedSrc = $state('');
	let failed = $derived(src !== '' && src === failedSrc);

	/** @type {DOMRectReadOnly | undefined} Space for the image, kept current by a ResizeObserver. */
	let area = $state();
	/** The loaded image's own size, tagged with its src so a new image starts unsized. */
	let natural = $state.raw({ src: '', width: 0, height: 0 });
	let size = $derived(
		area && natural.src === src
			? fitImage(natural, { width: area.width, height: area.height })
			: null
	);

	/** @param {Event} event */
	function handleLoad(event) {
		const img = /** @type {HTMLImageElement} */ (event.currentTarget);
		natural = {
			src: img.getAttribute('src') ?? '',
			width: img.naturalWidth,
			height: img.naturalHeight
		};
	}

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
	<div class="image-area" bind:contentRect={area}>
		{#if failed}
			<div class="empty-state">
				<h2>Can't display this file</h2>
				<p>It may be damaged or in a format this browser can't show. Use Next to continue.</p>
			</div>
		{:else if src}
			<!-- Sized by fitImage; the CSS limits keep it inside even before that's measured. -->
			<img
				{src}
				{alt}
				class:flipped
				class:greyscale
				style:width={size ? `${size.width}px` : null}
				style:height={size ? `${size.height}px` : null}
				onload={handleLoad}
				onerror={handleError}
			/>
		{:else}
			<div class="empty-state">
				<h2>No reference loaded</h2>
				<p>Select a folder to start.</p>
			</div>
		{/if}
	</div>
	{#if children}
		<div class="stage-nav">
			{@render children()}
		</div>
	{/if}
</section>

<style>
	/*
	 * Two rows: the image area takes all the height the controls row leaves. Both tracks
	 * are minmax(0, …), so the image area's size never depends on the image, and the
	 * padding keeps the image off the edges and clear of the timer bar and rounded corners.
	 * The bottom is roomier because it also holds the controls.
	 */
	.stage {
		position: relative;
		min-width: 0;
		min-height: 0;
		padding: 3rem 3rem 1.25rem;
		display: grid;
		grid-template: minmax(0, 1fr) auto / minmax(0, 1fr);
		row-gap: 1.75rem;
		overflow: hidden;
		border-radius: 7px;
		background: var(--stage);
	}

	.image-area {
		min-width: 0;
		min-height: 0;
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		place-items: center;
	}

	/*
	 * fitImage sets the exact size. The limits below are the safety net: whatever the
	 * size says, the image can't leave the image area, and object-fit keeps its shape
	 * if a limit ever squeezes one side (e.g. for a frame during a window resize).
	 */
	img {
		display: block;
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: 100%;
		min-width: 0;
		min-height: 0;
		object-fit: contain;
	}

	.stage-nav {
		display: flex;
		justify-content: center;
		min-width: 0;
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

	/* Phones and small windows: a smaller margin keeps more room for the image. */
	@media (max-width: 760px), (max-height: 560px) {
		.stage {
			padding: 1.25rem 1rem 0.75rem;
			row-gap: 1rem;
		}
	}
</style>
