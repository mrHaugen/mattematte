<script lang="ts">
	import type { FactDisplay } from '#lib/v2/facts.ts';

	let {
		display,
		withAnswer = false,
		typed = null
	}: {
		display: FactDisplay;
		withAnswer?: boolean;
		/** what the child has typed so far (numpad mode); null hides the "=" part */
		typed?: string | null;
	} = $props();

	// Same glyphs as v1: a middle dot for multiplication, a colon for division
	const symbol = $derived(display.symbol === '×' ? '·' : ':');
	const compact = $derived(withAnswer || typed !== null);
</script>

<div
	class="text-center font-extrabold tracking-wide tabular-nums {compact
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
	{:else if typed !== null}
		<span class="text-slate-400">=</span>
		{#if typed === ''}
			<span class="text-slate-300" aria-hidden="true">_</span>
		{:else}
			<span class="text-emerald-600">{typed}</span>
		{/if}
	{/if}
</div>
