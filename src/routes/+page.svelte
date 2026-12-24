<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import CategoryMenu from '#lib/components/CategoryMenu.svelte';
	import ImageNav from '#lib/components/ImageNav.svelte';
	import PracticeTools from '#lib/components/PracticeTools.svelte';
	import ReferenceStage from '#lib/components/ReferenceStage.svelte';
	import StatusBar from '#lib/components/StatusBar.svelte';
	import TrainerControls from '#lib/components/TrainerControls.svelte';
	import {
		collectImagesFromDirectory,
		entriesFromFileList,
		entriesFromServerLibrary,
		entriesInCategory,
		listCategories,
		sortEntries
	} from '#lib/library.js';
	import { readTimerSeconds, saveTimerSeconds } from '#lib/preferences.js';
	import { shortcutFor } from '#lib/shortcuts.js';
	import {
		createTimer,
		formatRemaining,
		isEnabled,
		isExpired,
		pause,
		remainingMs,
		reset,
		resume,
		start
	} from '#lib/timer.js';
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

	/** @type {ImageEntry[]} Every image in the folder. */
	let allEntries = $state.raw([]);
	let selectedCategory = $state('');
	let folderName = $state('');
	let nav = $state.raw(createNavigator(0));
	let scanning = $state(false);
	let pickerBlocked = $state(false);
	let status = $state.raw({ message: INITIAL_MESSAGE, tone: /** @type {Tone} */ ('neutral') });
	let currentUrl = $state('');

	let flipped = $state(false);
	let greyscale = $state(false);
	let timerSeconds = $state(0);
	let timer = $state.raw(createTimer(0));
	/** Clock for the countdown; updated by the ticker while the timer runs. */
	let now = $state(0);

	let categories = $derived(listCategories(allEntries));
	/** Images being practised with; `nav` holds indices into this list. */
	let entries = $derived(entriesInCategory(allEntries, selectedCategory));
	let currentEntry = $derived(entries[currentIndex(nav)]);
	let hasImages = $derived(entries.length > 0);
	let timerLeftMs = $derived(remainingMs(timer, now));
	let timerProgress = $derived(
		isEnabled(timer) && hasImages ? timerLeftMs / timer.durationMs : null
	);

	onMount(() => {
		timerSeconds = readTimerSeconds();
		timer = createTimer(timerSeconds * 1000);
		loadServerLibrary();
	});

	// Ticks only while the timer runs; moves on when the pose time is up.
	$effect(() => {
		if (!timer.running) return;

		now = Date.now();
		const id = setInterval(() => {
			now = Date.now();
			if (isExpired(timer, now)) next();
		}, 200);
		return () => clearInterval(id);
	});

	// One object URL for the image on screen, revoked when it changes or the page unmounts.
	$effect(() => {
		if (!currentEntry) {
			currentUrl = '';
			return;
		}

		if (typeof currentEntry.source === 'string') {
			currentUrl = currentEntry.source;
			return;
		}

		const url = URL.createObjectURL(currentEntry.source);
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

	/** After any image change: full pose time again, and say which image is shown. */
	function afterNavigate() {
		now = Date.now();
		timer = reset(timer, now);
		if (currentEntry) setStatus(currentEntry.path, 'success');
	}

	function random() {
		nav = showRandom(nav);
		afterNavigate();
	}

	function previous() {
		nav = goPrevious(nav);
		afterNavigate();
	}

	function next() {
		nav = goNext(nav);
		afterNavigate();
	}

	/** @param {number} seconds */
	function changeTimer(seconds) {
		timerSeconds = seconds;
		saveTimerSeconds(seconds);
		now = Date.now();
		timer = createTimer(seconds * 1000);
		if (hasImages) timer = start(timer, now);
	}

	function toggleTimer() {
		if (!isEnabled(timer) || !hasImages) return;
		now = Date.now();
		timer = timer.running ? pause(timer, now) : resume(timer, now);
	}

	/** @param {KeyboardEvent} event */
	function handleKeydown(event) {
		const action = shortcutFor(event);
		if (!action) return;

		// Keep Space from also clicking a focused button or scrolling.
		event.preventDefault();
		if (scanning) return;

		switch (action) {
			case 'previous':
				if (canGoPrevious(nav)) previous();
				break;
			case 'next':
				if (hasImages) next();
				break;
			case 'random':
				if (hasImages) random();
				break;
			case 'toggleTimer':
				toggleTimer();
				break;
			case 'flip':
				flipped = !flipped;
				break;
			case 'greyscale':
				greyscale = !greyscale;
				break;
		}
	}

	/**
	 * @param {string} name
	 * @param {ImageEntry[]} found
	 * @param {number} skipped Image files or subfolders that couldn't be read.
	 */
	function loadEntries(name, found, skipped) {
		allEntries = sortEntries(found);
		selectedCategory = '';
		folderName = name || 'Selected folder';
		const skippedNote = skipped ? `, ${skipped} unreadable skipped` : '';

		if (!entries.length) {
			nav = createNavigator(0);
			timer = createTimer(timerSeconds * 1000);
			setStatus(
				skipped
					? `No readable image files were found in that folder${skippedNote}.`
					: 'No supported image files were found in that folder.',
				'error'
			);
			return;
		}

		startPractice();
		const count = `${entries.length} image${entries.length === 1 ? '' : 's'}`;
		setStatus(`${count} loaded${skippedNote}. ${currentEntry?.path ?? ''}`, 'success');
	}

	/** Shows a first image from the current entries, with an empty history and a full timer. */
	function startPractice() {
		nav = showRandom(createNavigator(entries.length));
		now = Date.now();
		timer = start(createTimer(timerSeconds * 1000), now);
	}

	/** @param {string} categoryName */
	function changeCategory(categoryName) {
		selectedCategory = categoryName;
		startPractice();
		setStatus(currentEntry?.path ?? '', 'success');
	}

	/**
	 * When the app runs on its own server with a library folder, opens those images right
	 * away. Static hosts answer with an empty library, so people select a folder instead.
	 */
	async function loadServerLibrary() {
		/** @type {{ name: string, images: string[] }} */
		let library;
		try {
			const response = await fetch(asset('library.json'), { cache: 'no-store' });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			library = await response.json();
		} catch (error) {
			console.error('Could not load the server library:', error);
			if (!hasImages && !scanning) {
				setStatus('Could not load the server library. Select a folder instead.', 'error');
			}
			return;
		}

		// Someone may have selected a folder in the meantime; keep theirs.
		if (!library.images.length || hasImages || scanning) return;

		const { folderName: name, entries: found } = entriesFromServerLibrary(
			library,
			asset('library.json').replace(/\.json$/, '/')
		);
		loadEntries(name, found, 0);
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

<svelte:window onkeydown={handleKeydown} />

<main class="shell" aria-labelledby="page-title">
	<section class="status-card" class:error={status.tone === 'error'}>
		<TrainerControls
			{scanning}
			{pickerBlocked}
			onPickDirectory={pickDirectory}
			onFilesSelected={filesSelected}
		/>
		{#if categories.length > 0}
			<CategoryMenu
				{categories}
				{selectedCategory}
				totalImageCount={allEntries.length}
				disabled={scanning}
				onCategoryChange={changeCategory}
			/>
		{/if}
		<PracticeTools
			active={hasImages}
			{timerSeconds}
			timerRunning={timer.running}
			remaining={formatRemaining(timerLeftMs)}
			{flipped}
			{greyscale}
			onTimerChange={changeTimer}
			onToggleTimer={toggleTimer}
			onToggleFlip={() => (flipped = !flipped)}
			onToggleGreyscale={() => (greyscale = !greyscale)}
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
		alt={currentEntry ? `Reference: ${currentEntry.path.split('/').pop()}` : ''}
		onError={imageFailed}
		{flipped}
		{greyscale}
		progress={timerProgress}
	>
		{#if hasImages}
			<ImageNav
				disabled={scanning}
				canPrevious={canGoPrevious(nav)}
				canNext={canGoNext(nav)}
				onPrevious={previous}
				onRandom={random}
				onNext={next}
			/>
		{/if}
	</ReferenceStage>
</main>

<style>
	.shell {
		width: 100%;
		height: 100vh;
		height: 100dvh;
		padding: 4px;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr);
		gap: 4px;
		overflow: hidden;
	}

	/* One slim row: title, navigation, timer, study aids, status. Wraps on narrow screens. */
	.status-card {
		min-width: 0;
		padding: 3px;
		display: flex;
		align-items: center;
		gap: 4px;
		border-radius: 7px;
		background: var(--panel);
	}

	.status-card.error {
		box-shadow: inset 0 0 0 1px var(--ink);
	}

	@media (max-width: 1180px) {
		.status-card {
			flex-wrap: wrap;
		}
	}
</style>
