<script lang="ts">
	import type { FactDisplay } from '#lib/v2/facts.ts';

	let { text, display, worked }: { text: string; display: FactDisplay; worked: string } = $props();

	const symbol = $derived(display.symbol === '×' ? '·' : ':');
</script>

<div
	class="flex flex-col items-center gap-1 rounded-2xl border-2 border-rose-200 bg-rose-50 px-5 py-3 text-rose-800 shadow-xs"
>
	<div class="flex items-center gap-3">
		<span class="text-base font-bold whitespace-nowrap">{text}</span>
		<span class="text-xl font-extrabold whitespace-nowrap" translate="no"
			>{display.left} {symbol} {display.right} = {display.answer}</span
		>
	</div>
	<p class="text-sm font-semibold text-rose-700" translate="no">{worked}</p>
</div>
