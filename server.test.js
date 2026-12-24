import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createArtTrainerServer, listLibraryImages } from './server.js';

/** @type {string} */
let temporaryDirectory;
/** @type {string} */
let libraryDirectory;
/** @type {string} */
let buildDirectory;
/** @type {import('node:http').Server[]} */
const servers = [];

/**
 * @param {string} path
 * @param {string} [content]
 */
async function writeTestFile(path, content = 'image bytes') {
	const fullPath = join(temporaryDirectory, path);
	await mkdir(join(fullPath, '..'), { recursive: true });
	await writeFile(fullPath, content);
}

/**
 * @param {Parameters<typeof createArtTrainerServer>[0]} options
 * @returns {Promise<number>} The port it listens on.
 */
async function startServer(options) {
	const server = createArtTrainerServer(options);
	servers.push(server);
	await new Promise((done) => server.listen(0, '127.0.0.1', () => done(undefined)));
	return /** @type {import('node:net').AddressInfo} */ (server.address()).port;
}

/**
 * Unlike fetch, node:http sends the path exactly as given, including `../`.
 * @param {number} port
 * @param {string} path
 * @param {import('node:http').RequestOptions} [options]
 * @returns {Promise<{ status: number | undefined, headers: import('node:http').IncomingHttpHeaders, body: string }>}
 */
function send(port, path, options = {}) {
	return new Promise((done, fail) => {
		request({ host: '127.0.0.1', port, path, ...options }, (response) => {
			let body = '';
			response.on('data', (chunk) => (body += chunk));
			response.on('end', () =>
				done({ status: response.statusCode, headers: response.headers, body })
			);
		})
			.on('error', fail)
			.end();
	});
}

beforeAll(async () => {
	temporaryDirectory = await mkdtemp(join(tmpdir(), 'art-trainer-server-'));
	libraryDirectory = join(temporaryDirectory, 'References');
	buildDirectory = join(temporaryDirectory, 'build');

	await writeTestFile('References/cover.jpg');
	await writeTestFile('References/poses/Größe 50% #1.png');
	await writeTestFile('References/poses/hands/h.webp');
	await writeTestFile('References/notes.txt', 'private notes');
	await writeTestFile('References/._cover.jpg');
	await writeTestFile('References/@eaDir/thumbnail.jpg');
	await writeTestFile('References/.trash/deleted.jpg');
	await writeTestFile('secret.jpg', 'secret');
	await writeTestFile('outside/secret.jpg', 'secret');
	// 'junction' needs no admin rights on Windows and is ignored on other systems.
	await symlink(join(temporaryDirectory, 'outside'), join(libraryDirectory, 'linked'), 'junction');

	await writeTestFile('build/index.html', '<h1>App</h1>');
	await writeTestFile('build/404.html', '<h1>Missing</h1>');
	await writeTestFile('build/library.json', '{"name":"","images":[]}');
	await writeTestFile('build/_app/immutable/app.js', 'app');
});

afterAll(async () => {
	for (const server of servers) server.close();
	await rm(temporaryDirectory, { recursive: true, force: true });
});

describe('listLibraryImages', () => {
	it('finds images in subfolders and skips other files, links, hidden and thumbnail folders', async () => {
		expect((await listLibraryImages(libraryDirectory)).sort()).toEqual([
			'cover.jpg',
			'poses/Größe 50% #1.png',
			'poses/hands/h.webp'
		]);
	});

	it('throws when the library folder itself is missing', async () => {
		await expect(listLibraryImages(join(temporaryDirectory, 'missing'))).rejects.toThrow('ENOENT');
	});
});

describe('server with a library', () => {
	/** @type {number} */
	let port;
	beforeAll(async () => {
		port = await startServer({ buildDirectory, libraryDirectory });
	});

	it('lists the library under its folder name', async () => {
		const { status, headers, body } = await send(port, '/library.json');

		expect(status).toBe(200);
		expect(headers['cache-control']).toBe('no-store');
		expect(JSON.parse(body)).toMatchObject({ name: 'References' });
		expect(JSON.parse(body).images).toHaveLength(3);
	});

	it('serves images, including names with special characters', async () => {
		const { status, headers, body } = await send(
			port,
			`/library/poses/${encodeURIComponent('Größe 50% #1.png')}`
		);

		expect(status).toBe(200);
		expect(headers['content-type']).toBe('image/png');
		expect(headers['x-content-type-options']).toBe('nosniff');
		expect(body).toBe('image bytes');
	});

	it('answers 304 when the browser already has the image', async () => {
		const first = await send(port, '/library/cover.jpg');
		const second = await send(port, '/library/cover.jpg', {
			headers: { 'If-None-Match': String(first.headers.etag) }
		});

		expect(second.status).toBe(304);
		expect(second.body).toBe('');
	});

	it.each([
		'/library/../secret.jpg',
		'/library/%2e%2e/secret.jpg',
		'/library/..%2fsecret.jpg',
		'/library/..%5csecret.jpg',
		'/library/poses/../../secret.jpg',
		'/library/linked/secret.jpg',
		'/library/notes.txt',
		'/library/cover.jpg%00.png',
		'/library/missing.jpg',
		'/library/poses',
		'/../secret.jpg'
	])('does not serve %s', async (path) => {
		const { status, body } = await send(port, path);

		expect(status).toBe(404);
		expect(body).not.toContain('secret');
		expect(body).not.toContain('private');
	});

	it('rejects malformed URLs and other methods', async () => {
		expect((await send(port, '/%')).status).toBe(400);
		expect((await send(port, '/', { method: 'POST' })).status).toBe(405);
	});
});

describe('server without a library', () => {
	/** @type {number} */
	let port;
	beforeAll(async () => {
		port = await startServer({ buildDirectory });
	});

	it('serves the app, caches hashed files and falls back to the 404 page', async () => {
		expect((await send(port, '/')).body).toBe('<h1>App</h1>');
		expect((await send(port, '/_app/immutable/app.js')).headers['cache-control']).toContain(
			'immutable'
		);
		expect(await send(port, '/nope')).toMatchObject({ status: 404, body: '<h1>Missing</h1>' });
	});

	it('returns the empty library that ships with the app, and no images', async () => {
		expect(JSON.parse((await send(port, '/library.json')).body).images).toEqual([]);
		expect((await send(port, '/library/cover.jpg')).status).toBe(404);
	});
});
