<script>
	import { onMount } from 'svelte';
	import PracticeTools from '#lib/components/PracticeTools.svelte';
	import ReferenceStage from '#lib/components/ReferenceStage.svelte';
	import StatusBar from '#lib/components/StatusBar.svelte';
	import TrainerControls from '#lib/components/TrainerControls.svelte';
	import { collectImagesFromDirectory, entriesFromFileList, sortEntries } from '#lib/library.js';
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

	/** @type {ImageEntry[]} */
	let entries = $state.raw([]);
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

	let currentEntry = $derived(entries[currentIndex(nav)]);
	let hasImages = $derived(entries.length > 0);
	let timerLeftMs = $derived(remainingMs(timer, now));
	let timerProgress = $derived(
		isEnabled(timer) && hasImages ? timerLeftMs / timer.durationMs : null
	);

	onMount(() => {
		timerSeconds = readTimerSeconds();
		timer = createTimer(timerSeconds * 1000);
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
		entries = sortEntries(found);
		folderName = name || 'Selected folder';
		nav = createNavigator(entries.length);
		timer = createTimer(timerSeconds * 1000);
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
		now = Date.now();
		timer = start(createTimer(timerSeconds * 1000), now);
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

<svelte:window onkeydown={handleKeydown} />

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
		alt={currentEntry ? `Reference: ${currentEntry.file.name}` : ''}
		onError={imageFailed}
		{flipped}
		{greyscale}
		progress={timerProgress}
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
