<script>
	import ReferenceStage from '#lib/components/ReferenceStage.svelte';
	import StatusBar from '#lib/components/StatusBar.svelte';
	import TrainerControls from '#lib/components/TrainerControls.svelte';
	import { collectImagesFromDirectory, entriesFromFileList, sortEntries } from '#lib/library.js';
	import {
		canGoNext,
		canGoPrevious,
		createNavigator,
		currentIndex,
		goNext,
		goPrevious,
		seenCount,
		showRandom
	} from '#lib/navigator.js';

	/** @typedef {import('#lib/library.js').ImageEntry} ImageEntry */
	/** @typedef {import('#lib/library.js').DirectoryHandleLike} DirectoryHandleLike */
	/** @typedef {'neutral' | 'success' | 'error'} Tone */
	/**
	 * `showDirectoryPicker` isn't in TypeScript's DOM types yet.
	 * @typedef {{ showDirectoryPicker(options?: { mode?: 'read' | 'readwrite' }): Promise<DirectoryHandleLike> }} PickerWindow
	 */

	const INITIAL_MESSAGE = 'Select a folder of references to begin. Images stay on this device.';

	/** @type {ImageEntry[]} */
	let entries = $state.raw([]);
	let folderName = $state('');
	let nav = $state.raw(createNavigator(0));
	let scanning = $state(false);
	let pickerBlocked = $state(false);
	let status = $state.raw({ message: INITIAL_MESSAGE, tone: /** @type {Tone} */ ('neutral') });
	let currentUrl = $state('');

	let currentEntry = $derived(entries[currentIndex(nav)]);

	// One object URL for the image on screen, revoked when it changes or the page unmounts.
	$effect(() => {
		if (!currentEntry) {
			currentUrl = '';
			return;
		}

		const url = URL.createObjectURL(currentEntry.file);
		currentUrl = url;
		return () => URL.revokeObjectURL(url);
	});

	/**
	 * @param {string} message
	 * @param {Tone} [tone]
	 */
	function setStatus(message, tone = 'neutral') {
		status = { message, tone };
	}

	function announceCurrent() {
		if (currentEntry) setStatus(currentEntry.path, 'success');
	}

	function random() {
		nav = showRandom(nav);
		announceCurrent();
	}

	function previous() {
		nav = goPrevious(nav);
		announceCurrent();
	}

	function next() {
		nav = goNext(nav);
		announceCurrent();
	}

	/**
	 * @param {string} name
	 * @param {ImageEntry[]} found
	 * @param {number} skipped Image files or subfolders that couldn't be read.
	 */
	function loadEntries(name, found, skipped) {
		entries = sortEntries(found);
		folderName = name || 'Selected folder';
		nav = createNavigator(entries.length);
		const skippedNote = skipped ? `, ${skipped} unreadable skipped` : '';

		if (!entries.length) {
			setStatus(
				skipped
					? `No readable image files were found in that folder${skippedNote}.`
					: 'No supported image files were found in that folder.',
				'error'
			);
			return;
		}

		nav = showRandom(nav);
		const count = `${entries.length} image${entries.length === 1 ? '' : 's'}`;
		setStatus(`${count} loaded${skippedNote}. ${currentEntry?.path ?? ''}`, 'success');
	}

	function showDirectoryPicker() {
		const picker = /** @type {PickerWindow} */ (/** @type {unknown} */ (window));
		return picker.showDirectoryPicker({ mode: 'read' });
	}

	async function pickDirectory() {
		if (scanning) return;

		const previousStatus = status;
		scanning = true;
		setStatus('Waiting for folder selection…');

		try {
			/** @type {DirectoryHandleLike} */
			let directory;
			try {
				directory = await showDirectoryPicker();
			} catch (error) {
				if (error instanceof DOMException && error.name === 'AbortError') {
					status = previousStatus;
				} else {
					// The picker exists but is blocked (browser policy, sandboxing).
					pickerBlocked = true;
					setStatus(
						'This browser blocked the folder picker. Select folder again to use folder upload instead.',
						'error'
					);
				}
				return;
			}

			setStatus('Scanning selected folder…');

			try {
				const { entries: found, skipped } = await collectImagesFromDirectory(directory, {
					onProgress: (count) => setStatus(`Scanning selected folder… ${count} images found`)
				});
				loadEntries(directory.name, found, skipped);
			} catch {
				setStatus('The browser could not read that folder.', 'error');
			}
		} finally {
			scanning = false;
		}
	}

	function imageFailed() {
		if (currentEntry) {
			setStatus(
				`Can't display ${currentEntry.path}. It may be damaged or not a real image.`,
				'error'
			);
		}
	}

	/** @param {FileList} files */
	function filesSelected(files) {
		const { folderName: name, entries: found } = entriesFromFileList(files);
		loadEntries(name, found, 0);
	}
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
		class:error={status.tone === 'error'}
		class:success={status.tone === 'success'}
	>
		<TrainerControls
			{scanning}
			canPrevious={canGoPrevious(nav)}
			canNext={canGoNext(nav)}
			{pickerBlocked}
			onPickDirectory={pickDirectory}
			onFilesSelected={filesSelected}
			onPrevious={previous}
			onRandom={random}
			onNext={next}
		/>
		<StatusBar
			{folderName}
			imageCount={entries.length}
			seenCount={seenCount(nav)}
			message={status.message}
		/>
	</section>

	<ReferenceStage
		src={currentUrl}
		alt={currentEntry ? `Reference: ${currentEntry.file.name}` : ''}
		onError={imageFailed}
	/>
</main>

<style>
	.shell {
		width: 100%;
		height: 100vh;
		height: 100dvh;
		padding: 0.5rem;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		gap: 0.5rem;
		overflow: hidden;
	}

	.status-card {
		min-width: 0;
		padding: 0.5rem 0.6rem;
		display: grid;
		gap: 0.45rem;
		border: 1px solid var(--border);
		border-radius: 0.6rem;
		background: var(--surface);
	}

	.status-card.success {
		border-color: color-mix(in srgb, var(--ok) 34%, var(--border));
	}

	.status-card.error {
		border-color: color-mix(in srgb, var(--danger) 46%, var(--border));
	}

	@media (max-width: 760px) {
		.status-card {
			padding: 0.45rem;
		}
	}

	@media (max-width: 560px) {
		.shell {
			padding: 0.35rem;
			gap: 0.35rem;
		}
	}
</style>
