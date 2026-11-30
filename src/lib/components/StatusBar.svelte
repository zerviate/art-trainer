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

<!-- Fills the rest of the header bar's row, right-aligned. -->
<div class="status">
	<p class="message" role="status">{message}</p>
	<div class="metric folder">
		<span>folder</span>
		<strong title={folderName}>{folderName || 'none'}</strong>
	</div>
	<div class="metric">
		<span>images</span>
		<strong>{imageCount}</strong>
	</div>
	<div class="metric">
		<span>seen</span>
		<strong>{seenCount}</strong>
	</div>
</div>

<style>
	.status {
		flex: 1 1 auto;
		min-width: 0;
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10px;
		padding: 0 6px;
	}

	.message {
		flex: 0 1 auto;
		min-width: 0;
		max-width: 36ch;
		margin: 0;
		color: var(--soft);
		font-size: 12px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.metric {
		flex: 0 0 auto;
		display: flex;
		align-items: baseline;
		gap: 4px;
	}

	.metric span {
		color: var(--soft);
		font-size: 11px;
	}

	.metric strong {
		font-size: 12px;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}

	.folder {
		flex-shrink: 1;
		min-width: 0;
	}

	.folder strong {
		max-width: 18ch;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* Below this width the bar wraps; the status takes its own line, left-aligned. */
	@media (max-width: 1180px) {
		.status {
			flex-basis: 100%;
			justify-content: flex-start;
			padding: 2px 6px;
		}

		.message {
			order: 1;
			flex: 1 1 auto;
			max-width: none;
		}
	}
</style>
