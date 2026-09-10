<script lang="ts">
	import type { FactDisplay } from '#lib/v2/facts.ts';

	let { display, withAnswer = false }: { display: FactDisplay; withAnswer?: boolean } = $props();

	// Same glyphs as v1: a middle dot for multiplication, a colon for division
	const symbol = $derived(display.symbol === '×' ? '·' : ':');
</script>

<div
	class="text-center font-extrabold tracking-wide {withAnswer
		? 'text-4xl sm:text-5xl'
		: 'text-5xl sm:text-6xl'}"
	translate="no"
>
	{display.left}
	<span class="text-slate-400">{symbol}</span>
	{display.right}
	{#if withAnswer}
		<span class="text-slate-400">=</span>
		<span class="text-emerald-500">{display.answer}</span>
	{/if}
</div>
