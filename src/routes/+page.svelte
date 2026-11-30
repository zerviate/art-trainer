<script>
	import { onDestroy, tick } from 'svelte';

	const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);

	let folderInput = $state();
	let folderName = $state('');
	let images = $state.raw([]);
	let currentEntry = $state(null);
	let currentUrl = $state('');
	let currentIndex = $state(-1);
	let shownCount = $state(0);
	let scanning = $state(false);
	let statusMessage = $state('Select a folder of references to begin. Images stay on this device.');
	let statusTone = $state('neutral');
	let imageViewport = $state();
	let imageNode = $state();
	let imageFitMode = $state('fit-fallback');

	let imageFitFrame = 0;

	let hasImages = $derived(images.length > 0);
	let canNavigate = $derived(hasImages && !scanning);
	let canSelectRandom = $derived(canNavigate);

	function extensionOf(filename) {
		const dotIndex = filename.lastIndexOf('.');
		return dotIndex >= 0 ? filename.slice(dotIndex).toLowerCase() : '';
	}

	function isImageFile(file) {
		return IMAGE_EXTENSIONS.has(extensionOf(file.name));
	}

	function setStatus(message, tone = 'neutral') {
		statusMessage = message;
		statusTone = tone;
	}

	function resetImageFit() {
		imageFitMode = 'fit-fallback';

		if (imageFitFrame) {
			cancelAnimationFrame(imageFitFrame);
			imageFitFrame = 0;
		}
	}

	function queueImageFit() {
		if (typeof window === 'undefined') return;

		if (imageFitFrame) {
			cancelAnimationFrame(imageFitFrame);
		}

		imageFitFrame = requestAnimationFrame(() => {
			imageFitFrame = 0;
			void applyImageFit();
		});
	}

	async function applyImageFit() {
		await tick();

		const viewport = imageViewport;
		const image = imageNode;

		if (!viewport || !image) return;

		const viewportRect = viewport.getBoundingClientRect();
		const viewportWidth = viewportRect.width;
		const viewportHeight = viewportRect.height;

		if (viewportWidth <= 0 || viewportHeight <= 0) {
			imageFitMode = 'fit-fallback';
			return;
		}

		if (!image.complete || image.naturalWidth <= 0 || image.naturalHeight <= 0) {
			imageFitMode = 'fit-fallback';
			return;
		}

		const imageRatio = image.naturalWidth / image.naturalHeight;
		const viewportRatio = viewportWidth / viewportHeight;

		imageFitMode = imageRatio >= viewportRatio ? 'fit-width' : 'fit-height';
	}

	function handleImageLoad(event) {
		imageNode = event.currentTarget;
		queueImageFit();
	}

	function observeImageViewport(node) {
		if (typeof ResizeObserver === 'undefined') {
			window.addEventListener('resize', queueImageFit);
			queueImageFit();

			return {
				destroy() {
					window.removeEventListener('resize', queueImageFit);
				}
			};
		}

		const observer = new ResizeObserver(() => {
			queueImageFit();
		});

		observer.observe(node);
		queueImageFit();

		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	function clearCurrentImage() {
		if (currentUrl) {
			URL.revokeObjectURL(currentUrl);
		}

		currentEntry = null;
		currentUrl = '';
		currentIndex = -1;
		imageNode = undefined;
		resetImageFit();
	}

	function showImage(index) {
		const entry = images[index];
		if (!entry) return;

		clearCurrentImage();
		currentEntry = entry;
		currentUrl = URL.createObjectURL(entry.file);
		currentIndex = index;
		shownCount += 1;

		queueImageFit();
	}

	function wrapImageIndex(index) {
		if (!images.length) return -1;

		return (index + images.length) % images.length;
	}

	function randomIndex() {
		if (images.length <= 1) return 0;

		let nextIndex = currentIndex;
		while (nextIndex === currentIndex) {
			nextIndex = Math.floor(Math.random() * images.length);
		}

		return nextIndex;
	}

	function pickRandomImage() {
		if (!images.length) {
			setStatus('Select a folder with supported image files first.', 'error');
			return;
		}

		const nextIndex = randomIndex();
		showImage(nextIndex);
		setStatus(images[nextIndex]?.path ?? 'Random reference loaded.', 'success');
	}

	function pickPreviousImage() {
		if (!images.length) {
			setStatus('Select a folder with supported image files first.', 'error');
			return;
		}

		const previousIndex =
			currentIndex === -1 ? images.length - 1 : wrapImageIndex(currentIndex - 1);

		if (previousIndex === -1) {
			setStatus('No supported image files are available.', 'error');
			return;
		}

		showImage(previousIndex);
		setStatus(images[previousIndex]?.path ?? 'Previous reference loaded.', 'success');
	}

	function pickNextImage() {
		if (!images.length) {
			setStatus('Select a folder with supported image files first.', 'error');
			return;
		}

		const nextIndex = currentIndex === -1 ? 0 : wrapImageIndex(currentIndex + 1);

		if (nextIndex === -1) {
			setStatus('No supported image files are available.', 'error');
			return;
		}

		showImage(nextIndex);
		setStatus(images[nextIndex]?.path ?? 'Next reference loaded.', 'success');
	}

	function resetLibrary() {
		clearCurrentImage();
		images = [];
		folderName = '';
		shownCount = 0;
	}

	async function collectImagesFromDirectory(directoryHandle, prefix = '') {
		const found = [];

		for await (const handle of directoryHandle.values()) {
			const path = prefix ? `${prefix}/${handle.name}` : handle.name;

			if (handle.kind === 'directory') {
				found.push(...(await collectImagesFromDirectory(handle, path)));
				continue;
			}

			if (handle.kind !== 'file') continue;

			const file = await handle.getFile();
			if (isImageFile(file)) {
				found.push({ file, path });
			}
		}

		return found;
	}

	function normalizeEntries(entries) {
		return [...entries].sort((a, b) => a.path.localeCompare(b.path));
	}

	function loadEntries(nextFolderName, entries) {
		resetLibrary();
		folderName = nextFolderName || 'Selected folder';
		images = normalizeEntries(entries);

		if (!images.length) {
			setStatus('No supported image files were found in that folder.', 'error');
			return;
		}

		setStatus(`${images.length} image${images.length === 1 ? '' : 's'} ready.`, 'success');
		pickRandomImage();
	}

	async function selectFolder() {
		if (scanning) return;

		if (typeof window !== 'undefined' && 'showDirectoryPicker' in window) {
			scanning = true;
			setStatus('Waiting for folder selection...', 'neutral');

			try {
				const directoryHandle = await window.showDirectoryPicker({ mode: 'read' });
				setStatus('Scanning selected folder...', 'neutral');
				const entries = await collectImagesFromDirectory(directoryHandle);
				loadEntries(directoryHandle.name, entries);
			} catch (error) {
				if (!(error instanceof DOMException && error.name === 'AbortError')) {
					setStatus('The browser could not read that folder.', 'error');
				}
			} finally {
				scanning = false;
			}

			return;
		}

		folderInput?.click();
	}

	async function handleFallbackSelection(event) {
		const input = event.currentTarget;
		const files = Array.from(input.files ?? []);
		input.value = '';

		if (!files.length) return;

		scanning = true;
		setStatus('Scanning selected folder...', 'neutral');

		try {
			const entries = files.filter(isImageFile).map((file) => ({
				file,
				path: file.webkitRelativePath || file.name
			}));
			const firstPath = entries[0]?.path ?? '';
			const nextFolderName = firstPath.includes('/') ? firstPath.split('/')[0] : 'Selected folder';
			loadEntries(nextFolderName, entries);
		} finally {
			scanning = false;
		}
	}

	onDestroy(() => {
		if (imageFitFrame) {
			cancelAnimationFrame(imageFitFrame);
		}

		clearCurrentImage();
	});
</script>

<svelte:head>
	<title>Art Trainer</title>
	<meta
		name="description"
		content="A private browser-based drawing practice app that picks random references from a selected local image folder."
	/>
</svelte:head>

<main class="shell" aria-labelledby="page-title">
	<section
		class="status-card"
		class:error={statusTone === 'error'}
		class:success={statusTone === 'success'}
	>
		<div class="status-main">
			<div class="title-block">
				<p class="label">local practice</p>
				<h1 id="page-title">Art Trainer</h1>
			</div>

			<div class="controls" aria-label="Trainer controls">
				<button class="primary" type="button" onclick={selectFolder} disabled={scanning}>
					{scanning ? 'Scanning' : 'Select folder'}
				</button>
				<button class="secondary" type="button" onclick={pickPreviousImage} disabled={!canNavigate}>
					Previous
				</button>
				<button
					class="secondary"
					type="button"
					onclick={pickRandomImage}
					disabled={!canSelectRandom}
				>
					Random
				</button>
				<button class="secondary" type="button" onclick={pickNextImage} disabled={!canNavigate}>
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
				onchange={handleFallbackSelection}
			/>
		</div>

		<div class="status-grid">
			<div class="metric">
				<span>folder</span>
				<strong>{folderName || 'none selected'}</strong>
			</div>
			<div class="metric compact">
				<span>images</span>
				<strong>{images.length}</strong>
			</div>
			<div class="metric compact">
				<span>shown</span>
				<strong>{shownCount}</strong>
			</div>
			<p class="message">{statusMessage}</p>
		</div>
	</section>

	<section class="stage" aria-live="polite">
		{#if currentUrl && currentEntry}
			<div class="image-wrap">
				<div class="image-viewport" bind:this={imageViewport} use:observeImageViewport>
					<img
						bind:this={imageNode}
						class:fit-width={imageFitMode === 'fit-width'}
						class:fit-height={imageFitMode === 'fit-height'}
						class:fit-fallback={imageFitMode === 'fit-fallback'}
						src={currentUrl}
						alt={`Reference: ${currentEntry.file.name}`}
						onload={handleImageLoad}
					/>
				</div>
			</div>
		{:else}
			<div class="empty-state">
				<div>
					<h2>No reference loaded</h2>
					<p>Select a folder to start.</p>
				</div>
			</div>
		{/if}
	</section>
</main>

<style>
	:global(:root) {
		--bg: #070b12;
		--fg: #e8eef8;
		--muted: #9aa8bd;
		--soft: #0d1421;
		--soft-2: #131d2d;
		--border: #243247;
		--accent: #8bb8ff;
		--danger: #ff7a7a;
		--ok: #7ee6a5;
	}

	:global(*) {
		box-sizing: border-box;
	}

	:global(html) {
		height: 100%;
		overflow: hidden;
	}

	:global(body) {
		margin: 0;
		height: 100%;
		min-width: 320px;
		overflow: hidden;
		background: var(--bg);
		color: var(--fg);
		font-family:
			Inter,
			ui-sans-serif,
			system-ui,
			-apple-system,
			BlinkMacSystemFont,
			'Segoe UI',
			sans-serif;
		font-size: 14px;
		line-height: 1.4;
	}

	:global(button) {
		font: inherit;
	}

	.shell {
		width: 100%;
		height: 100vh;
		height: 100dvh;
		max-height: 100vh;
		max-height: 100dvh;
		margin: 0 auto;
		padding: 0.5rem;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		gap: 0.5rem;
		overflow: hidden;
	}

	.status-card,
	.stage {
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: 0.6rem;
		background: var(--soft);
	}

	.status-card {
		padding: 0.5rem 0.6rem;
		display: grid;
		gap: 0.45rem;
		border-color: var(--border);
	}

	.status-card.success {
		border-color: color-mix(in srgb, var(--ok) 34%, var(--border));
	}

	.status-card.error {
		border-color: color-mix(in srgb, var(--danger) 46%, var(--border));
	}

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

	h1,
	h2,
	p {
		margin-top: 0;
	}

	h1 {
		margin: 0;
		font-size: 0.98rem;
		font-weight: 650;
		letter-spacing: -0.01em;
	}

	.label,
	.metric span {
		margin: 0;
		color: var(--muted);
		font-size: 0.72rem;
		line-height: 1.1;
		text-transform: lowercase;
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
		background: var(--soft-2);
		cursor: pointer;
		transition:
			border-color 120ms ease,
			background-color 120ms ease,
			color 120ms ease,
			opacity 120ms ease;
	}

	button:hover:not(:disabled) {
		border-color: var(--accent);
		background: #172235;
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
		background: #1b2a42;
		color: var(--accent);
		font-weight: 650;
	}

	.primary:hover:not(:disabled) {
		background: #213450;
	}

	.secondary {
		font-weight: 600;
	}

	.folder-input {
		position: fixed;
		inline-size: 1px;
		block-size: 1px;
		opacity: 0;
		pointer-events: none;
	}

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

	.stage {
		position: relative;
		min-height: 0;
		display: block;
		overflow: hidden;
		background: #05080d;
	}

	.image-wrap {
		position: absolute;
		inset: 0;
		min-width: 0;
		min-height: 0;
		display: block;
		overflow: hidden;
		padding: 0.35rem;
		background: #05080d;
	}

	.image-viewport {
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
	}

	.image-viewport img {
		display: block;
		flex: 0 0 auto;
		object-fit: contain;
		object-position: center;
		border-radius: 0.35rem;
		max-width: 100%;
		max-height: 100%;
		min-width: 0;
		min-height: 0;
	}

	.image-viewport img.fit-fallback {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.image-viewport img.fit-width {
		width: 100%;
		height: auto;
	}

	.image-viewport img.fit-height {
		width: auto;
		height: 100%;
	}

	.empty-state {
		width: 100%;
		height: 100%;
		padding: 1rem;
		display: grid;
		place-items: center;
		text-align: center;
		color: var(--muted);
	}

	.empty-state h2 {
		margin: 0 0 0.25rem;
		font-size: 1rem;
		font-weight: 600;
		color: var(--fg);
	}

	.empty-state p {
		margin: 0;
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

		.status-card {
			padding: 0.45rem;
		}

		.status-grid {
			grid-template-columns: minmax(0, 1fr) 4.5rem 4.5rem;
			gap: 0.45rem;
		}

		.message {
			grid-column: 1 / -1;
		}
	}

	@media (max-width: 560px) {
		.shell {
			padding: 0.35rem;
			gap: 0.35rem;
		}

		.title-block {
			justify-content: space-between;
		}

		.status-grid {
			grid-template-columns: minmax(0, 1fr) 4rem 4rem;
		}

		button {
			flex-basis: calc(50% - 0.25rem);
		}
	}
</style>
