<script>
	/**
	 * Limits practice to one subfolder, such as `poses` or `architecture`.
	 *
	 * @typedef {object} Props
	 * @property {Array<{ name: string, imageCount: number }>} categories
	 * @property {string} selectedCategory '' for every image.
	 * @property {number} totalImageCount
	 * @property {boolean} disabled
	 * @property {(categoryName: string) => void} onCategoryChange
	 */

	/** @type {Props} */
	let { categories, selectedCategory, totalImageCount, disabled, onCategoryChange } = $props();
</script>

<select
	class="btn"
	aria-label="Category"
	title="Practice with one subfolder"
	value={selectedCategory}
	{disabled}
	onchange={(event) => onCategoryChange(event.currentTarget.value)}
>
	<option value="">All ({totalImageCount})</option>
	{#each categories as category (category.name)}
		<option value={category.name}>{category.name} ({category.imageCount})</option>
	{/each}
</select>

<style>
	select {
		flex: 0 1 auto;
		min-width: 0;
		max-width: 22ch;
		padding-right: 6px;
		text-overflow: ellipsis;
	}
</style>
