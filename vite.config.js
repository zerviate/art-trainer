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
				paths: { base }
			})
		],
		test: {
			include: ['src/**/*.test.js'],
			environment: 'node'
		}
	};
});
