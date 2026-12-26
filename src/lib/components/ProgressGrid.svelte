<script lang="ts">
	import type { FactId, Operation } from '#lib/facts.ts';
	import type { ProgressCell } from '#lib/progress.ts';

	import { STATUS_BG, STATUS_LABEL, STATUSES } from './progress-status.ts';

	let {
		grid,
		selected,
		op,
		onselect
	}: {
		grid: ProgressCell[][];
		selected: FactId | null;
		op: Operation;
		onselect: (cell: ProgressCell) => void;
	} = $props();

	const factors = $derived(grid[0]?.map((cell) => cell.b) ?? []);
	const columns = $derived(factors.length + 1);

	function label(cell: ProgressCell): string {
		const fact =
			op === 'division' ? `${cell.a * cell.b} delt på ${cell.b}` : `${cell.a} ganger ${cell.b}`;
		return `${fact}, ${STATUS_LABEL[cell.status]}`;
	}
</script>

<div translate="no">
	<div
		class="grid gap-0.5"
		style="grid-template-columns: repeat({columns}, minmax(0, 1fr))"
		role="group"
		aria-label="Fremgang per regnestykke"
	>
		<div aria-hidden="true"></div>
		{#each factors as factor (factor)}
			<div
				class="flex aspect-square items-center justify-center text-[0.65rem] font-bold text-slate-500 tabular-nums"
				aria-hidden="true"
			>
				{factor}
			</div>
		{/each}
		{#each grid as row (row[0].a)}
			<div
				class="flex aspect-square items-center justify-center text-[0.65rem] font-bold text-slate-500 tabular-nums"
				aria-hidden="true"
			>
				{row[0].a}
			</div>
			{#each row as cell (cell.b)}
				{const active = $derived(cell.id === selected)}
				<button
					type="button"
					class="aspect-square w-full rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600 {STATUS_BG[
						cell.status
					]} {active ? 'ring-2 ring-sky-500 ring-offset-1' : ''}"
					aria-label={label(cell)}
					aria-pressed={active}
					onclick={() => onselect(cell)}
				></button>
			{/each}
		{/each}
	</div>

	<ul
		class="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-500"
	>
		{#each STATUSES as status (status)}
			<li class="flex items-center gap-1">
				<span class="inline-block h-2.5 w-2.5 rounded-sm {STATUS_BG[status]}" aria-hidden="true"
				></span>
				{STATUS_LABEL[status]}
			</li>
		{/each}
	</ul>
</div>
