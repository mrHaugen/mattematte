<script lang="ts">
	import type { FactDisplay } from '#lib/v2/facts.ts';

	let { text, display }: { text: string; display: FactDisplay } = $props();

	const symbol = $derived(display.symbol === '×' ? '·' : ':');
</script>

<div
	class="flex items-center gap-3 rounded-2xl border-2 border-rose-200 bg-rose-50 px-5 py-3 text-rose-800 shadow-xs"
>
	<span class="text-base font-bold whitespace-nowrap">{text}</span>
	<span class="text-xl font-extrabold whitespace-nowrap" translate="no"
		>{display.left} {symbol} {display.right} = {display.answer}</span
	>
</div>
