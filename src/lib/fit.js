/**
 * Display size for a reference image inside the stage's image area.
 *
 * Large images shrink to fit exactly. Small images are enlarged so most references
 * end up a similar size, but only in small steps (STEP) and never past MAX_UPSCALE,
 * so tiny files don't turn into a blur. Either way the result always fits the box.
 */

/** Small images are enlarged at most this much. */
export const MAX_UPSCALE = 2;

/** Enlargement goes up in steps of this size: 1, 1.1, 1.2 … MAX_UPSCALE. */
export const STEP = 0.1;

/** @typedef {{ width: number, height: number }} Size */

/**
 * @param {Size} natural The image's own size in pixels.
 * @param {Size} box The space available for it.
 * @returns {Size & { scale: number } | null} Whole-pixel size that fits the box, or null
 *   when a size is unknown (zero, negative or not a number), so CSS limits apply instead.
 */
export function fitImage(natural, box) {
	if (![natural.width, natural.height, box.width, box.height].every((n) => n > 0 && isFinite(n))) {
		return null;
	}

	const fit = Math.min(box.width / natural.width, box.height / natural.height);
	// Round down to a whole step so the enlarged image never passes the fit.
	const stepped = Math.round(Math.floor(fit / STEP + 1e-9) * STEP * 1000) / 1000;
	const scale = fit <= 1 ? fit : Math.max(1, Math.min(MAX_UPSCALE, stepped));

	return {
		width: Math.max(1, Math.min(box.width, Math.floor(natural.width * scale))),
		height: Math.max(1, Math.min(box.height, Math.floor(natural.height * scale))),
		scale
	};
}
