<script lang="ts">
	import DotArray from '#lib/v2/components/DotArray.svelte';
	import type { HintStep } from '#lib/v2/strategies.ts';

	let {
		steps,
		revealed,
		onreveal
	}: {
		steps: HintStep[];
		/** how many steps the child has asked for so far */
		revealed: number;
		onreveal: () => void;
	} = $props();

	const shown = $derived(steps.slice(0, revealed));
	const next = $derived(revealed < steps.length ? steps[revealed] : null);
	const buttonLabel = $derived(
		revealed === 0 ? '💡 Vis hint' : next?.kind === 'array' ? 'Vis bilde' : 'Neste hint'
	);
</script>

<div class="flex flex-col items-center gap-3" translate="no">
	{#if shown.length > 0}
		<div
			class="card flex w-full flex-col items-center gap-2 px-6 py-4 text-base font-semibold text-slate-500"
		>
			{#each shown as step, index (index)}
				{#if step.kind === 'text'}
					<div class="w-full text-left">
						<span class="mr-2 font-extrabold text-violet-400">{index + 1}</span>{step.text}
					</div>
				{:else}
					<DotArray array={step.array} />
				{/if}
			{/each}
		</div>
	{/if}
	{#if next}
		<button
			type="button"
			class="rounded-full border-2 border-slate-200 bg-white/80 px-4 py-1.5 text-sm font-semibold text-slate-500 shadow-xs transition-colors hover:border-violet-300 hover:text-violet-600"
			onclick={onreveal}>{buttonLabel}</button
		>
	{/if}
</div>
