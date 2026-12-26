<script lang="ts">
	import type { Operation } from '#lib/facts.ts';
	import { formatThinkTime, type ProgressCell } from '#lib/progress.ts';

	import { STATUS_LABEL, STATUS_PILL } from './progress-status.ts';

	let { cell, op }: { cell: ProgressCell; op: Operation } = $props();

	const product = $derived(cell.a * cell.b);
	const spoken = $derived(
		op === 'division'
			? `${product} delt på ${cell.b} er ${cell.a}`
			: `${cell.a} ganger ${cell.b} er ${product}`
	);
	const stats = $derived([
		{ label: 'Snitt', value: formatThinkTime(cell.record.avgThinkMs) },
		{ label: 'Forsøk', value: String(cell.record.attempts) },
		{ label: 'Bom', value: String(cell.record.errors) },
		{ label: 'Hint', value: String(cell.record.hints) }
	]);
	/** oldest → newest */
	const recent = $derived(cell.record.recent.slice(-5));
</script>

<div class="flex flex-col gap-3" translate="no">
	<div class="flex items-center justify-between gap-3">
		<div class="text-2xl font-extrabold tracking-wide tabular-nums">
			<span aria-hidden="true">
				{#if op === 'division'}
					{product} <span class="text-slate-500">:</span>
					{cell.b}
					<span class="text-slate-500">=</span> <span class="text-emerald-600">{cell.a}</span>
				{:else}
					{cell.a} <span class="text-slate-500">·</span>
					{cell.b}
					<span class="text-slate-500">=</span> <span class="text-emerald-600">{product}</span>
				{/if}
			</span>
			<span class="sr-only">{spoken}</span>
		</div>
		<span class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold {STATUS_PILL[cell.status]}">
			{STATUS_LABEL[cell.status]}
		</span>
	</div>

	<dl class="grid grid-cols-2 gap-2 text-sm">
		{#each stats as stat (stat.label)}
			<div class="flex items-baseline justify-between rounded-xl bg-slate-50 px-3 py-1.5">
				<dt class="font-semibold text-slate-500">{stat.label}</dt>
				<dd class="font-extrabold text-slate-700 tabular-nums">{stat.value}</dd>
			</div>
		{/each}
		<div class="col-span-2 flex items-baseline justify-between rounded-xl bg-slate-50 px-3 py-1.5">
			<dt class="font-semibold text-slate-500">Sist</dt>
			<dd class="flex gap-1.5 font-extrabold">
				{#if recent.length === 0}
					<span class="text-slate-500">–</span>
				{:else}
					{#each recent as result, index (`${result.at}-${index}`)}
						<span
							class={result.ok ? 'text-emerald-700' : 'text-rose-700'}
							role="img"
							aria-label={result.ok ? 'riktig' : 'bom'}
						>
							{result.ok ? '✓' : '✗'}
						</span>
					{/each}
				{/if}
			</dd>
		</div>
	</dl>
</div>
