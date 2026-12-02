import { describe, expect, it } from 'vitest';
import { MAX_UPSCALE, fitImage } from './fit.js';

const box = { width: 1000, height: 800 };

describe('fitImage', () => {
	it('enlarges small images, but never more than MAX_UPSCALE', () => {
		const size = fitImage({ width: 120, height: 80 }, box);

		expect(size).toEqual({ width: 240, height: 160, scale: MAX_UPSCALE });
	});

	it('enlarges in whole steps, rounding down so it still fits', () => {
		// The exact fit would be 800 / 500 = 1.6 (width allows 1.666…).
		expect(fitImage({ width: 600, height: 500 }, box)?.scale).toBe(1.6);
		// The exact fit is 1000 / 870 ≈ 1.149, so the step below is 1.1.
		expect(fitImage({ width: 870, height: 300 }, box)).toEqual({
			width: 957,
			height: 330,
			scale: 1.1
		});
	});

	it('keeps an image at its own size when less than one step of room is left', () => {
		expect(fitImage({ width: 950, height: 400 }, box)).toEqual({
			width: 950,
			height: 400,
			scale: 1
		});
	});

	it('shrinks large images to fit exactly, keeping their shape', () => {
		const size = fitImage({ width: 6000, height: 4000 }, box);

		expect(size).toEqual({ width: 1000, height: 666, scale: 1000 / 6000 });
	});

	it('fits very tall and very wide images on their long side', () => {
		expect(fitImage({ width: 300, height: 3000 }, box)).toMatchObject({ width: 80, height: 800 });
		expect(fitImage({ width: 3000, height: 300 }, box)).toMatchObject({
			width: 1000,
			height: 100
		});
	});

	it('never returns a size larger than the box', () => {
		const naturals = [
			[1, 1],
			[7, 3],
			[333, 777],
			[999, 799],
			[1001, 801],
			[1234, 567],
			[20000, 3]
		];
		const boxes = [
			[1000, 800],
			[343.5, 228.7],
			[17, 911],
			[1, 1]
		];

		for (const [nw, nh] of naturals) {
			for (const [bw, bh] of boxes) {
				const size = fitImage({ width: nw, height: nh }, { width: bw, height: bh });
				expect(size?.width).toBeLessThanOrEqual(Math.max(1, bw));
				expect(size?.height).toBeLessThanOrEqual(Math.max(1, bh));
				expect(size?.scale).toBeLessThanOrEqual(MAX_UPSCALE);
			}
		}
	});

	it('returns null while a size is unknown', () => {
		expect(fitImage({ width: 0, height: 0 }, box)).toBeNull();
		expect(fitImage({ width: 100, height: 100 }, { width: 0, height: 500 })).toBeNull();
		expect(fitImage({ width: NaN, height: 100 }, box)).toBeNull();
	});
});
