import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ command, isPreview }) => {
	// The dev server runs at the root; builds and previews use the Pages sub-path
	// (BASE_PATH=/art-trainer in CI).
	const base = /** @type {'' | `/${string}`} */ (
		command === 'build' || isPreview ? process.env.BASE_PATH || '' : ''
	);

	return {
		plugins: [
			sveltekit({
				adapter: adapter({
					pages: 'build',
					assets: 'build',
					fallback: '404.html'
				}),
				paths: { base },
				// Emitted as a <meta> tag with hashes for SvelteKit's inline scripts, so it also
				// works on GitHub Pages, which can't send headers. Cloudflare adds the
				// header-only protections (frame-ancestors etc.) from static/_headers.
				csp: {
					mode: 'auto',
					directives: {
						'default-src': ['self'],
						'script-src': ['self'],
						// The app template uses an inline style attribute.
						'style-src': ['self', 'unsafe-inline'],
						// Selected images are shown through blob: URLs; small assets may be inlined as data:.
						'img-src': ['self', 'blob:', 'data:'],
						'connect-src': ['self'],
						'object-src': ['none'],
						'base-uri': ['self'],
						'form-action': ['none']
					}
				}
			})
		],
		test: {
			include: ['src/**/*.test.js', 'server.test.js'],
			environment: 'node'
		}
	};
});
