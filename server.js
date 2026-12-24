/**
 * Serves the built app, for running it locally (`npm start`) or in Docker.
 *
 * With a library folder set, the app opens with those images ready. The server
 * then answers two extra routes:
 *   /library.json     the library's name and image paths (static hosts ship an empty one)
 *   /library/<path>   one image from the library
 *
 * Settings come from environment variables: LIBRARY_DIR, PORT and HOST.
 */

import { createReadStream } from 'node:fs';
import { readdir, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isImageName } from './src/lib/library.js';

/** @typedef {import('node:http').IncomingMessage} IncomingMessage */
/** @typedef {import('node:http').ServerResponse} ServerResponse */

const DEFAULT_BUILD_DIRECTORY = fileURLToPath(new URL('./build', import.meta.url));

/** @type {Record<string, string>} */
const CONTENT_TYPES = {
	'.avif': 'image/avif',
	'.css': 'text/css; charset=utf-8',
	'.gif': 'image/gif',
	'.html': 'text/html; charset=utf-8',
	'.jpeg': 'image/jpeg',
	'.jpg': 'image/jpeg',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.txt': 'text/plain; charset=utf-8',
	'.webp': 'image/webp',
	'.woff2': 'font/woff2'
};

/** The page's main Content-Security-Policy is a <meta> tag (see vite.config.js). */
const SECURITY_HEADERS = {
	'Content-Security-Policy': "frame-ancestors 'none'",
	'Cross-Origin-Resource-Policy': 'same-origin',
	'Referrer-Policy': 'no-referrer',
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY'
};

/**
 * Hidden folders and Synology's `@eaDir` hold thumbnails and deleted files, not references.
 * @param {string} directoryName
 */
function isSkippedDirectory(directoryName) {
	return directoryName.startsWith('.') || directoryName === '@eaDir';
}

/**
 * Finds every image in a folder and its subfolders. Subfolders that can't be read
 * are skipped with a warning; only an unreadable library folder itself throws.
 * @param {string} libraryDirectory
 * @returns {Promise<string[]>} Paths relative to the folder, using `/`.
 */
export async function listLibraryImages(libraryDirectory) {
	/** @type {string[]} */
	const imagePaths = [];

	/** @param {string} relativeDirectory */
	async function walk(relativeDirectory) {
		const children = await readdir(join(libraryDirectory, relativeDirectory), {
			withFileTypes: true
		});

		for (const child of children) {
			const childPath = relativeDirectory ? `${relativeDirectory}/${child.name}` : child.name;

			if (child.isDirectory() && !isSkippedDirectory(child.name)) {
				try {
					await walk(childPath);
				} catch (error) {
					console.warn(`Skipped unreadable folder ${childPath}: ${error}`);
				}
			} else if (child.isFile() && isImageName(child.name)) {
				imagePaths.push(childPath);
			}
		}
	}

	await walk('');
	return imagePaths;
}

/**
 * Turns a requested path into a real file inside a folder. Links are resolved first,
 * so neither `../` nor a link can reach a file outside it.
 * @param {string} directory
 * @param {string} requestedPath
 * @returns {Promise<{ filePath: string, size: number, modifiedMs: number } | null>}
 */
async function findFileInside(directory, requestedPath) {
	try {
		const realDirectory = await realpath(directory);
		const filePath = await realpath(resolve(realDirectory, `./${requestedPath}`));
		// A drive root such as D:\ already ends with a separator.
		const directoryPrefix = realDirectory.endsWith(sep) ? realDirectory : realDirectory + sep;
		if (!filePath.startsWith(directoryPrefix)) return null;

		const fileStats = await stat(filePath);
		if (!fileStats.isFile()) return null;
		return { filePath, size: fileStats.size, modifiedMs: fileStats.mtimeMs };
	} catch {
		// Missing, unreadable or not a valid path: all "not found" to the browser.
		return null;
	}
}

/**
 * @param {IncomingMessage} request
 * @param {ServerResponse} response
 * @param {{ filePath: string, size: number, modifiedMs: number }} file
 * @param {{ statusCode?: number, cacheControl: string }} options
 */
function sendFile(request, response, file, { statusCode = 200, cacheControl }) {
	const entityTag = `"${file.size}-${Math.trunc(file.modifiedMs)}"`;
	response.setHeader('Cache-Control', cacheControl);
	response.setHeader('ETag', entityTag);

	if (statusCode === 200 && request.headers['if-none-match'] === entityTag) {
		response.writeHead(304).end();
		return;
	}

	response.writeHead(statusCode, {
		'Content-Length': file.size,
		'Content-Type':
			CONTENT_TYPES[extname(file.filePath).toLowerCase()] ?? 'application/octet-stream'
	});
	if (request.method === 'HEAD') {
		response.end();
		return;
	}

	createReadStream(file.filePath)
		.on('error', (error) => response.destroy(error))
		.pipe(response);
}

/**
 * @param {ServerResponse} response
 * @param {number} statusCode
 * @param {string} message
 */
function sendText(response, statusCode, message) {
	response.writeHead(statusCode, { 'Content-Type': CONTENT_TYPES['.txt'] }).end(message);
}

/**
 * @param {{ buildDirectory?: string, libraryDirectory?: string }} [options]
 *   Without a library folder it serves only the app, and people select a folder there.
 */
export function createArtTrainerServer({
	buildDirectory = DEFAULT_BUILD_DIRECTORY,
	libraryDirectory
} = {}) {
	/**
	 * @param {IncomingMessage} request
	 * @param {ServerResponse} response
	 */
	async function handleRequest(request, response) {
		for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.setHeader(name, value);

		if (request.method !== 'GET' && request.method !== 'HEAD') {
			response.setHeader('Allow', 'GET, HEAD');
			sendText(response, 405, 'Method not allowed');
			return;
		}

		let requestedPath;
		try {
			requestedPath = decodeURIComponent((request.url ?? '/').split('?')[0]);
		} catch {
			sendText(response, 400, 'Bad request');
			return;
		}

		if (libraryDirectory && requestedPath === '/library.json') {
			// Listed on every page load, so new images appear after a refresh.
			const body = JSON.stringify({
				name: basename(resolve(libraryDirectory)),
				images: await listLibraryImages(libraryDirectory)
			});
			response.writeHead(200, {
				'Cache-Control': 'no-store',
				'Content-Type': CONTENT_TYPES['.json']
			});
			response.end(request.method === 'HEAD' ? undefined : body);
			return;
		}

		if (libraryDirectory && requestedPath.startsWith('/library/')) {
			const imagePath = requestedPath.slice('/library/'.length);
			const image = isImageName(imagePath) && (await findFileInside(libraryDirectory, imagePath));
			if (image) sendFile(request, response, image, { cacheControl: 'private, no-cache' });
			else sendText(response, 404, 'Image not found');
			return;
		}

		const appPath = requestedPath.endsWith('/') ? `${requestedPath}index.html` : requestedPath;
		const appFile = await findFileInside(buildDirectory, appPath);
		if (appFile) {
			// SvelteKit puts a content hash in these file names, so they never change.
			const isImmutable = requestedPath.startsWith('/_app/immutable/');
			sendFile(request, response, appFile, {
				cacheControl: isImmutable ? 'public, max-age=31536000, immutable' : 'no-cache'
			});
			return;
		}

		const notFoundPage = await findFileInside(buildDirectory, '404.html');
		if (notFoundPage) {
			sendFile(request, response, notFoundPage, { statusCode: 404, cacheControl: 'no-cache' });
		} else {
			sendText(response, 404, 'Not found');
		}
	}

	return createServer((request, response) => {
		handleRequest(request, response).catch((error) => {
			console.error(`${request.method} ${request.url} failed:`, error);
			if (response.headersSent) response.destroy();
			else sendText(response, 500, 'Server error');
		});
	});
}

async function startFromEnvironment() {
	const libraryDirectory = process.env.LIBRARY_DIR || undefined;
	const port = Number(process.env.PORT || 8080);
	// Only this computer by default. The Docker image sets 0.0.0.0, where the published port decides.
	const host = process.env.HOST || '127.0.0.1';

	if (!Number.isInteger(port) || port < 0 || port > 65535) {
		throw new Error(`PORT must be a number from 0 to 65535, not "${process.env.PORT}".`);
	}
	if (!(await findFileInside(DEFAULT_BUILD_DIRECTORY, 'index.html'))) {
		throw new Error('The app is not built yet. Run "npm run build" first.');
	}

	let librarySummary = 'No library folder set: select a folder in the app.';
	if (libraryDirectory) {
		/** @type {string[]} */
		let imagePaths;
		try {
			imagePaths = await listLibraryImages(libraryDirectory);
		} catch (error) {
			throw new Error(`Can't read the library folder "${libraryDirectory}": ${error}`);
		}
		librarySummary = `Library: ${libraryDirectory} (${imagePaths.length} images)`;
	}

	const server = createArtTrainerServer({ libraryDirectory });
	server.on('error', (error) => {
		console.error(`Can't start on port ${port}: ${error.message}`);
		process.exit(1);
	});
	server.listen(port, host, () => {
		console.log(librarySummary);
		console.log(`Art Trainer is running at http://localhost:${port}/`);
	});

	// As the main process in a container, Node ignores these unless they are handled.
	for (const signal of ['SIGINT', 'SIGTERM']) {
		process.on(signal, () => {
			server.close(() => process.exit(0));
			server.closeAllConnections();
		});
	}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		await startFromEnvironment();
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	}
}
