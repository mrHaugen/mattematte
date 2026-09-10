<script lang="ts">
	import DotArray from '#lib/v2/components/DotArray.svelte';
	import FactPrompt from '#lib/v2/components/FactPrompt.svelte';
	import type { FactDisplay } from '#lib/v2/facts.ts';
	import type { Strategy } from '#lib/v2/strategies.ts';

	let {
		display,
		strategy,
		note = '',
		onready
	}: {
		display: FactDisplay;
		strategy: Strategy;
		/** shown above the fact after a copy that did not match */
		note?: string;
		onready: () => void;
	} = $props();
</script>

<div class="card flex w-full max-w-sm flex-col items-center gap-3 px-6 py-5 text-center">
	<div class="text-xs font-bold tracking-wide text-emerald-600 uppercase">Nytt regnestykke!</div>
	{#if note}
		<div class="rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700">{note}</div>
	{/if}
	<FactPrompt {display} withAnswer />
	<p class="font-semibold text-slate-600" translate="no">{strategy.worked}</p>
	{#if strategy.array}
		<DotArray array={strategy.array} />
	{/if}
	<p class="text-sm font-semibold text-slate-500">Se godt på det, så svarer du selv etterpå.</p>
	<button class="btn btn-primary w-full py-3 text-xl" onclick={onready}>Jeg er klar</button>
</div>
