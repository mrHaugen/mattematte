<script lang="ts">
	import type { ArraySpec } from '#lib/v2/strategies.ts';

	let { array, label }: { array: ArraySpec; label?: string } = $props();

	// Grid geometry in viewBox units: one dot per cell, a half-cell gap where the grouping splits.
	const UNIT = 10;
	const RADIUS = 3.6;
	const GAP = UNIT / 2;
	// A row of more than five dots gets a smaller gap after the fifth, so "9" reads as five and
	// four at a glance (the five-structure of ten-frames) instead of being counted one by one.
	// Quieter than the row split, which carries the strategy.
	const FIVE = 5;
	const FIVE_GAP = UNIT * 0.45;
	// Rendered size caps so a 10 × 10 fits at 380 px and a tall 10 × 2 does not run off the card.
	const MAX_WIDTH = 240;
	const MAX_HEIGHT = 200;
	// …and a cap per cell so a 1 × 2 array is still two small dots, not two balloons.
	const MAX_CELL = 28;

	/** first row (0-based) drawn as "the second group" (the amber or the faded part) */
	const splitAt = $derived(
		array.splitAfterRow ?? (array.ghostRows ? array.rows - array.ghostRows : null)
	);
	const ghostFrom = $derived(array.ghostRows ? array.rows - array.ghostRows : null);
	const fiveGap = $derived(array.cols > FIVE);

	const dots = $derived.by(() => {
		const list: { cx: number; cy: number; amber: boolean; ghost: boolean }[] = [];
		for (let row = 0; row < array.rows; row++) {
			const offset = splitAt !== null && row >= splitAt ? GAP : 0;
			for (let col = 0; col < array.cols; col++) {
				list.push({
					cx: col * UNIT + UNIT / 2 + (fiveGap && col >= FIVE ? FIVE_GAP : 0),
					cy: row * UNIT + UNIT / 2 + offset,
					amber: array.splitAfterRow !== undefined && row >= array.splitAfterRow,
					ghost: ghostFrom !== null && row >= ghostFrom
				});
			}
		}
		return list;
	});

	const viewWidth = $derived(array.cols * UNIT + (fiveGap ? FIVE_GAP : 0));
	const viewHeight = $derived(array.rows * UNIT + (splitAt !== null ? GAP : 0));
	const scale = $derived(Math.min(MAX_WIDTH / viewWidth, MAX_HEIGHT / viewHeight, MAX_CELL / UNIT));
	const width = $derived(Math.round(viewWidth * scale));
	const height = $derived(Math.round(viewHeight * scale));

	const ariaLabel = $derived(label ?? `${array.rows} rader med ${array.cols} prikker`);
</script>

<svg
	viewBox="0 0 {viewWidth} {viewHeight}"
	{width}
	{height}
	class="h-auto max-w-full"
	role="img"
	aria-label={ariaLabel}
>
	{#each dots as dot, index (index)}
		<circle
			cx={dot.cx}
			cy={dot.cy}
			r={RADIUS}
			class={dot.amber ? 'fill-amber-400' : 'fill-emerald-500'}
			fill-opacity={dot.ghost ? 0.25 : 1}
			stroke={dot.ghost ? 'currentColor' : 'none'}
			stroke-width={dot.ghost ? 0.6 : 0}
			stroke-dasharray={dot.ghost ? '1.5 1.5' : undefined}
		/>
	{/each}
</svg>
