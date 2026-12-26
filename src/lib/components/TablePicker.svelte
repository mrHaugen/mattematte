<script lang="ts">
	let {
		tables = $bindable(),
		range,
		recommended = null
	}: {
		tables: number[];
		range: { min: number; max: number };
		/** the table the research order suggests next; shown as a small chip */
		recommended?: number | null;
	} = $props();

	const all = $derived(Array.from({ length: range.max - range.min + 1 }, (_, i) => range.min + i));
	const isSmall = $derived(range.max <= 10);

	function toggle(table: number) {
		const next = tables.includes(table) ? tables.filter((t) => t !== table) : [...tables, table];
		tables = next.sort((a, b) => a - b);
	}

	const selected = 'border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-50';
</script>

<div>
	<div class="grid gap-2 {isSmall ? 'grid-cols-5' : 'grid-cols-3'}" translate="no">
		{#each all as table (table)}
			{const on = $derived(tables.includes(table))}
			{const hint = $derived(table === recommended)}
			<button
				type="button"
				class="btn btn-white relative py-1.5 text-lg {on ? selected : ''}"
				aria-pressed={on}
				aria-label="{table}-gangen{hint ? ', anbefalt neste' : ''}"
				title={hint ? 'Anbefalt neste' : undefined}
				onclick={() => toggle(table)}
			>
				{table}
				{#if hint}
					<span
						class="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-sky-700 px-1.5 text-[0.6rem] leading-4 font-bold whitespace-nowrap text-white"
						aria-hidden="true"
					>
						Anbefalt
					</span>
				{/if}
			</button>
		{/each}
	</div>
	<div class="mt-1.5 flex items-center justify-between text-xs font-semibold text-slate-500">
		<div class="flex gap-3">
			<button
				type="button"
				class="rounded-md px-1 py-0.5 hover:text-slate-700 hover:underline"
				onclick={() => (tables = [...all])}
			>
				Velg alle
			</button>
			<button
				type="button"
				class="rounded-md px-1 py-0.5 hover:text-slate-700 hover:underline"
				onclick={() => (tables = [])}
			>
				Fjern alle
			</button>
		</div>
		{#if tables.length === 0}
			<span class="text-slate-500" aria-live="polite">Velg minst én tabell</span>
		{/if}
	</div>
</div>
