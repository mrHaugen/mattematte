<script lang="ts">
	import { COUNT_OPTIONS, TIME_OPTIONS_MINUTES } from '#lib/session-url.ts';
	import type { Limit } from '#lib/settings.ts';

	let { value = $bindable() }: { value: Limit } = $props();

	function timeLabel(minutes: number): { value: string; unit: string } {
		if (minutes === 0.5) return { value: '30', unit: 'sekunder' };
		return { value: String(minutes), unit: minutes === 1 ? 'minutt' : 'minutter' };
	}

	function isTime(minutes: number) {
		return value.kind === 'time' && value.seconds === minutes * 60;
	}

	function isCount(items: number) {
		return value.kind === 'count' && value.items === items;
	}

	const selected = 'border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-50';
</script>

<div class="flex flex-col gap-3">
	<div>
		<h2 class="mb-2 text-sm font-bold text-slate-500">Med klokke</h2>
		<div class="grid grid-cols-3 gap-2" translate="no">
			{#each TIME_OPTIONS_MINUTES as minutes (minutes)}
				{const label = $derived(timeLabel(minutes))}
				<button
					type="button"
					class="btn btn-white flex-col py-2 {isTime(minutes) ? selected : ''}"
					aria-pressed={isTime(minutes)}
					onclick={() => (value = { kind: 'time', seconds: minutes * 60 })}
				>
					<span class="text-xl font-extrabold">{label.value}</span>
					<span
						class="text-[0.65rem] font-semibold tracking-wide uppercase {isTime(minutes)
							? 'text-emerald-700'
							: 'text-slate-500'}"
					>
						{label.unit}
					</span>
				</button>
			{/each}
		</div>
	</div>
	<div>
		<h2 class="mb-2 text-sm font-bold text-slate-500">Uten klokke</h2>
		<div class="grid grid-cols-2 gap-2" translate="no">
			{#each COUNT_OPTIONS as items (items)}
				<button
					type="button"
					class="btn btn-white flex-col py-2 {isCount(items) ? selected : ''}"
					aria-pressed={isCount(items)}
					onclick={() => (value = { kind: 'count', items })}
				>
					<span class="text-xl font-extrabold">{items}</span>
					<span
						class="text-[0.65rem] font-semibold tracking-wide uppercase {isCount(items)
							? 'text-emerald-700'
							: 'text-slate-500'}"
					>
						oppgaver
					</span>
				</button>
			{/each}
		</div>
	</div>
</div>
