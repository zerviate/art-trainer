/**
 * Reference images and where they come from: a folder selected in the browser
 * (File System Access API in Chromium, `<input webkitdirectory>` elsewhere), or the
 * library folder of the server the app runs on (see server.js).
 */

export const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);

/** How many images to find between progress callbacks while scanning. */
const PROGRESS_EVERY = 25;

/**
 * @typedef {object} ImageEntry
 * @property {File | string} source A file selected in the browser, or the URL of a server image.
 * @property {string} path Path relative to the selected folder, using `/`.
 */

/**
 * The parts of the File System Access API the scanner uses. Declared here so
 * tests can pass plain objects.
 * @typedef {{ kind: 'file', name: string, getFile(): Promise<File> }} FileHandleLike
 * @typedef {{ kind: 'directory', name: string, values(): AsyncIterable<FileHandleLike | DirectoryHandleLike> }} DirectoryHandleLike
 */

/**
 * True for files with a supported image extension. macOS `._name.jpg`
 * metadata files (AppleDouble) are excluded: they carry an image extension
 * but are not images.
 * @param {string} name
 * @returns {boolean}
 */
export function isImageName(name) {
	if (name.startsWith('._')) return false;

	const dotIndex = name.lastIndexOf('.');
	return dotIndex >= 0 && IMAGE_EXTENSIONS.has(name.slice(dotIndex).toLowerCase());
}

/**
 * Recursively collects image files. Only files with an image extension are
 * opened. Files and subfolders that can't be read are counted as skipped
 * instead of stopping the scan; only an unreadable top-level folder throws.
 * @param {DirectoryHandleLike} directory
 * @param {{ onProgress?: (found: number) => void }} [options]
 * @returns {Promise<{ entries: ImageEntry[], skipped: number }>}
 */
export async function collectImagesFromDirectory(directory, { onProgress } = {}) {
	/** @type {ImageEntry[]} */
	const entries = [];
	let skipped = 0;

	/**
	 * @param {DirectoryHandleLike} handle
	 * @param {string} prefix
	 */
	async function walk(handle, prefix) {
		for await (const child of handle.values()) {
			const path = prefix ? `${prefix}/${child.name}` : child.name;

			if (child.kind === 'directory') {
				try {
					await walk(child, path);
				} catch {
					skipped += 1;
				}
				continue;
			}

			if (child.kind !== 'file' || !isImageName(child.name)) continue;

			try {
				entries.push({ source: await child.getFile(), path });
			} catch {
				skipped += 1;
				continue;
			}

			if (entries.length % PROGRESS_EVERY === 0) onProgress?.(entries.length);
		}
	}

	await walk(directory, '');
	return { entries, skipped };
}

/**
 * Builds entries from the files of an `<input webkitdirectory>` selection.
 * @param {Iterable<File>} files
 * @returns {{ folderName: string, entries: ImageEntry[] }}
 */
export function entriesFromFileList(files) {
	const all = Array.from(files);
	const nestedPath = all.find((file) => file.webkitRelativePath?.includes('/'))?.webkitRelativePath;
	const folderName = nestedPath ? nestedPath.split('/')[0] : '';

	return {
		folderName,
		entries: all
			.filter((file) => isImageName(file.name))
			.map((file) => ({
				source: file,
				// These paths start with the selected folder's own name; the picker's don't.
				path: file.webkitRelativePath
					? file.webkitRelativePath.slice(folderName.length + 1)
					: file.name
			}))
	};
}

/**
 * Builds entries from a server's `library.json`. Static hosts ship one without images.
 * @param {{ name: string, images: string[] }} library
 * @param {string} imageBaseUrl URL of the server's library folder, ending in `/`.
 * @returns {{ folderName: string, entries: ImageEntry[] }}
 */
export function entriesFromServerLibrary(library, imageBaseUrl) {
	return {
		folderName: library.name,
		entries: library.images.map((path) => ({
			source: imageBaseUrl + path.split('/').map(encodeURIComponent).join('/'),
			path
		}))
	};
}

/**
 * The first-level subfolders that contain images, such as `poses` or `architecture`.
 * @param {ImageEntry[]} entries
 * @returns {Array<{ name: string, imageCount: number }>} In the order of the entries.
 */
export function listCategories(entries) {
	/** @type {Map<string, number>} */
	const imageCounts = new Map();

	for (const { path } of entries) {
		if (!path.includes('/')) continue;
		const name = path.split('/')[0];
		imageCounts.set(name, (imageCounts.get(name) ?? 0) + 1);
	}

	return Array.from(imageCounts, ([name, imageCount]) => ({ name, imageCount }));
}

/**
 * @param {ImageEntry[]} entries
 * @param {string} categoryName A name from `listCategories`, or '' for every image.
 * @returns {ImageEntry[]}
 */
export function entriesInCategory(entries, categoryName) {
	return categoryName
		? entries.filter((entry) => entry.path.startsWith(`${categoryName}/`))
		: entries;
}

/**
 * Sorts entries by path, with numbers in natural order (img2 before img10).
 * @param {ImageEntry[]} entries
 * @returns {ImageEntry[]}
 */
export function sortEntries(entries) {
	return [...entries].sort((a, b) =>
		a.path.localeCompare(b.path, undefined, { numeric: true, sensitivity: 'base' })
	);
}
