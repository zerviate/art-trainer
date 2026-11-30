/**
 * Reading a local folder of reference images, through either the File System
 * Access API (Chromium) or the `<input webkitdirectory>` fallback.
 */

export const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif']);

/** How many images to find between progress callbacks while scanning. */
const PROGRESS_EVERY = 25;

/**
 * @typedef {object} ImageEntry
 * @property {File} file
 * @property {string} path Path relative to the selected folder, using `/`.
 */

/**
 * The parts of the File System Access API the scanner uses. Declared here so
 * tests can pass plain objects.
 * @typedef {{ kind: 'file', name: string, getFile(): Promise<File> }} FileHandleLike
 * @typedef {{ kind: 'directory', name: string, values(): AsyncIterable<FileHandleLike | DirectoryHandleLike> }} DirectoryHandleLike
 */

/**
 * @param {string} name
 * @returns {boolean}
 */
export function isImageName(name) {
	const dotIndex = name.lastIndexOf('.');
	return dotIndex >= 0 && IMAGE_EXTENSIONS.has(name.slice(dotIndex).toLowerCase());
}

/**
 * Recursively collects image files. Only files with an image extension are
 * opened, and files that can't be read are counted as skipped instead of
 * stopping the scan.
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
				await walk(child, path);
				continue;
			}

			if (child.kind !== 'file' || !isImageName(child.name)) continue;

			try {
				entries.push({ file: await child.getFile(), path });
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

	return {
		folderName: nestedPath ? nestedPath.split('/')[0] : '',
		entries: all
			.filter((file) => isImageName(file.name))
			.map((file) => ({ file, path: file.webkitRelativePath || file.name }))
	};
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
