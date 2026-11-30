<script>
	/**
	 * @typedef {object} Props
	 * @property {string} folderName
	 * @property {number} imageCount
	 * @property {number} seenCount Distinct images shown so far.
	 * @property {string} message
	 */

	/** @type {Props} */
	let { folderName, imageCount, seenCount, message } = $props();
</script>

<div class="status-grid">
	<div class="metric">
		<span>folder</span>
		<strong>{folderName || 'none selected'}</strong>
	</div>
	<div class="metric compact">
		<span>images</span>
		<strong>{imageCount}</strong>
	</div>
	<div class="metric compact">
		<span>seen</span>
		<strong>{seenCount}</strong>
	</div>
	<p class="message" role="status">{message}</p>
</div>

<style>
	.status-grid {
		min-width: 0;
		padding-top: 0.45rem;
		border-top: 1px solid var(--border);
		display: grid;
		grid-template-columns: minmax(8rem, 1fr) 5.5rem 5.5rem minmax(12rem, 1.45fr);
		gap: 0.6rem;
		align-items: end;
	}

	.metric {
		min-width: 0;
		display: grid;
		gap: 0.12rem;
	}

	.metric span {
		color: var(--muted);
		font-size: 0.72rem;
		line-height: 1.1;
		text-transform: lowercase;
	}

	.metric strong,
	.message {
		margin: 0;
		min-width: 0;
		color: var(--fg);
		font-size: 0.86rem;
		font-weight: 550;
		line-height: 1.25;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.metric.compact strong {
		font-variant-numeric: tabular-nums;
	}

	.message {
		color: var(--muted);
	}

	@media (max-width: 760px) {
		.status-grid {
			grid-template-columns: minmax(0, 1fr) 4.5rem 4.5rem;
			gap: 0.45rem;
		}

		.message {
			grid-column: 1 / -1;
		}
	}

	@media (max-width: 560px) {
		.status-grid {
			grid-template-columns: minmax(0, 1fr) 4rem 4rem;
		}
	}
</style>
