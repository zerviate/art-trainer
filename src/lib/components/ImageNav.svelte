<script>
	/**
	 * Previous / Random / Next, shown under the image so they're close at hand while drawing.
	 *
	 * @typedef {object} Props
	 * @property {boolean} disabled Turns all three off, e.g. while a folder is being scanned.
	 * @property {boolean} canPrevious
	 * @property {boolean} canNext Also enables Random.
	 * @property {() => void} onPrevious
	 * @property {() => void} onRandom
	 * @property {() => void} onNext
	 */

	/** @type {Props} */
	let { disabled, canPrevious, canNext, onPrevious, onRandom, onNext } = $props();
</script>

<div class="image-nav" role="group" aria-label="Image navigation">
	<button
		class="btn"
		type="button"
		onclick={onPrevious}
		disabled={disabled || !canPrevious}
		aria-keyshortcuts="ArrowLeft"
		title="Previous image (←)"
	>
		<span aria-hidden="true">←</span> Previous
	</button>
	<button
		class="btn btn-primary"
		type="button"
		onclick={onRandom}
		disabled={disabled || !canNext}
		aria-keyshortcuts="Space"
		title="Random image (Space)"
	>
		Random
	</button>
	<button
		class="btn"
		type="button"
		onclick={onNext}
		disabled={disabled || !canNext}
		aria-keyshortcuts="ArrowRight"
		title="Next image (→)"
	>
		Next <span aria-hidden="true">→</span>
	</button>
</div>

<style>
	/* A small bar in the header's colours, so it reads the same in both themes. */
	.image-nav {
		display: flex;
		gap: 4px;
		padding: 3px;
		border-radius: 7px;
		background: var(--panel);
	}

	.btn {
		min-height: 34px;
		padding: 0 16px;
	}

	.btn-primary {
		min-width: 96px;
	}

	@media (max-width: 760px) {
		.btn {
			padding: 0 12px;
		}
	}
</style>
