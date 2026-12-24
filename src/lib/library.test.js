import { describe, expect, it, vi } from 'vitest';
import {
	collectImagesFromDirectory,
	entriesFromFileList,
	entriesFromServerLibrary,
	entriesInCategory,
	isImageName,
	listCategories,
	sortEntries
} from './library.js';

/** @typedef {import('./library.js').FileHandleLike} FileHandleLike */
/** @typedef {import('./library.js').DirectoryHandleLike} DirectoryHandleLike */

/**
 * @param {string} name
 * @param {{ fail?: boolean }} [options]
 * @returns {FileHandleLike}
 */
function fileHandle(name, { fail = false } = {}) {
	return {
		kind: 'file',
		name,
		getFile: vi.fn(async () => {
			if (fail) throw new DOMException('Not readable', 'NotReadableError');
			return new File(['x'], name);
		})
	};
}

/**
 * @param {string} name
 * @param {Array<FileHandleLike | DirectoryHandleLike>} children
 * @returns {DirectoryHandleLike}
 */
function directoryHandle(name, children) {
	return {
		kind: 'directory',
		name,
		async *values() {
			yield* children;
		}
	};
}

describe('isImageName', () => {
	it('accepts supported extensions in any case', () => {
		for (const name of ['a.jpg', 'b.JPEG', 'c.png', 'd.webp', 'e.gif', 'f.AVIF']) {
			expect(isImageName(name)).toBe(true);
		}
	});

	it('rejects other files', () => {
		for (const name of ['notes.txt', 'raw.psd', 'jpg', '.DS_Store', 'archive.png.zip']) {
			expect(isImageName(name)).toBe(false);
		}
	});

	it('rejects macOS ._ metadata files that carry an image extension', () => {
		expect(isImageName('._photo.jpg')).toBe(false);
		expect(isImageName('._.png')).toBe(false);
		expect(isImageName('_photo.jpg')).toBe(true);
	});
});

describe('collectImagesFromDirectory', () => {
	it('recurses into subfolders and builds relative paths', async () => {
		const root = directoryHandle('refs', [
			fileHandle('a.png'),
			directoryHandle('hands', [
				fileHandle('h1.jpg'),
				directoryHandle('left', [fileHandle('l.webp')])
			])
		]);

		const { entries } = await collectImagesFromDirectory(root);

		expect(entries.map((entry) => entry.path)).toEqual([
			'a.png',
			'hands/h1.jpg',
			'hands/left/l.webp'
		]);
	});

	it('does not open files that are not images', async () => {
		const text = fileHandle('notes.txt');
		const { entries } = await collectImagesFromDirectory(
			directoryHandle('refs', [text, fileHandle('a.png')])
		);

		expect(text.getFile).not.toHaveBeenCalled();
		expect(entries).toHaveLength(1);
	});

	it('skips unreadable files instead of stopping', async () => {
		const root = directoryHandle('refs', [
			fileHandle('a.png'),
			fileHandle('locked.png', { fail: true }),
			fileHandle('b.png')
		]);

		const { entries, skipped } = await collectImagesFromDirectory(root);

		expect(entries.map((entry) => entry.path)).toEqual(['a.png', 'b.png']);
		expect(skipped).toBe(1);
	});

	it('skips unreadable subfolders instead of stopping', async () => {
		/** @type {DirectoryHandleLike} */
		const locked = {
			kind: 'directory',
			name: 'locked',
			async *values() {
				throw new DOMException('Permission denied', 'NotAllowedError');
			}
		};
		const root = directoryHandle('refs', [
			fileHandle('a.png'),
			locked,
			directoryHandle('poses', [fileHandle('b.png')])
		]);

		const { entries, skipped } = await collectImagesFromDirectory(root);

		expect(entries.map((entry) => entry.path)).toEqual(['a.png', 'poses/b.png']);
		expect(skipped).toBe(1);
	});

	it('throws when the selected folder itself cannot be read', async () => {
		/** @type {DirectoryHandleLike} */
		const root = {
			kind: 'directory',
			name: 'refs',
			async *values() {
				throw new DOMException('Permission denied', 'NotAllowedError');
			}
		};

		await expect(collectImagesFromDirectory(root)).rejects.toThrow('Permission denied');
	});

	it('reports progress while scanning', async () => {
		const files = Array.from({ length: 60 }, (_, i) => fileHandle(`${i}.png`));
		const onProgress = vi.fn();

		await collectImagesFromDirectory(directoryHandle('refs', files), { onProgress });

		expect(onProgress.mock.calls).toEqual([[25], [50]]);
	});
});

describe('entriesFromFileList', () => {
	/**
	 * @param {string} relativePath
	 */
	function inputFile(relativePath) {
		const file = new File(['x'], relativePath.split('/').pop() ?? relativePath);
		Object.defineProperty(file, 'webkitRelativePath', { value: relativePath });
		return file;
	}

	it('keeps images, uses paths inside the folder and takes the folder name from the paths', () => {
		const { folderName, entries } = entriesFromFileList([
			inputFile('refs/readme.txt'),
			inputFile('refs/a.png'),
			inputFile('refs/poses/b.jpg')
		]);

		expect(folderName).toBe('refs');
		expect(entries.map((entry) => entry.path)).toEqual(['a.png', 'poses/b.jpg']);
	});

	it('finds the folder name even when the folder has no images', () => {
		expect(entriesFromFileList([inputFile('empty/readme.txt')])).toEqual({
			folderName: 'empty',
			entries: []
		});
	});
});

describe('sortEntries', () => {
	it('sorts paths in natural number order without mutating the input', () => {
		const entries = ['img10.png', 'img2.png', 'Img1.png'].map((path) => ({
			source: new File([], path),
			path
		}));

		expect(sortEntries(entries).map((entry) => entry.path)).toEqual([
			'Img1.png',
			'img2.png',
			'img10.png'
		]);
		expect(entries[0].path).toBe('img10.png');
	});
});

describe('entriesFromServerLibrary', () => {
	it('builds image URLs that are safe for any file name', () => {
		const { folderName, entries } = entriesFromServerLibrary(
			{ name: 'References', images: ['poses/Größe 50% #1?.jpg'] },
			'/library/'
		);

		expect(folderName).toBe('References');
		expect(entries).toEqual([
			{
				source: '/library/poses/Gr%C3%B6%C3%9Fe%2050%25%20%231%3F.jpg',
				path: 'poses/Größe 50% #1?.jpg'
			}
		]);
	});
});

describe('categories', () => {
	const entries = ['cover.jpg', 'poses/a.jpg', 'poses/hands/b.jpg', 'poses-old/c.jpg'].map(
		(path) => ({ source: `/library/${path}`, path })
	);

	it('counts the images in each first-level subfolder, including nested ones', () => {
		expect(listCategories(entries)).toEqual([
			{ name: 'poses', imageCount: 2 },
			{ name: 'poses-old', imageCount: 1 }
		]);
	});

	it('returns only the chosen category, and everything without one', () => {
		expect(entriesInCategory(entries, 'poses').map((entry) => entry.path)).toEqual([
			'poses/a.jpg',
			'poses/hands/b.jpg'
		]);
		expect(entriesInCategory(entries, '')).toBe(entries);
	});
});
