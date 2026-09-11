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
	const numbered = $derived(steps.filter((step) => step.kind === 'text').length > 1);
	const buttonLabel = $derived(
		revealed === 0 ? '💡 Vis hint' : next?.kind === 'array' ? 'Vis bilde' : 'Neste hint'
	);
</script>

<div class="flex w-full flex-col items-center gap-3">
	{#if shown.length > 0}
		<!-- Visually secondary to the task: a tinted note with its own heading, so a hint line
			 like "11 + 1 = 12" is never mistaken for the question the buttons answer. -->
		<div
			class="flex w-full flex-col gap-2 rounded-2xl border-2 border-violet-100 bg-violet-50/70 px-4 py-3 text-left"
			aria-live="polite"
		>
			<div class="text-xs font-bold tracking-wide text-violet-500 uppercase">
				💡 Slik kan du tenke
			</div>
			{#each shown as step, index (index)}
				{#if step.kind === 'text'}
					<div class="flex items-start gap-2.5">
						{#if numbered}
							<span
								class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-200 text-xs font-extrabold text-violet-700"
								aria-hidden="true">{index + 1}</span
							>
						{/if}
						<div class="min-w-0">
							{#if step.title}
								<div class="text-xs font-semibold text-slate-500">{step.title}</div>
							{/if}
							<div class="text-base font-bold text-slate-600 tabular-nums" translate="no">
								{step.text}
							</div>
						</div>
					</div>
				{:else}
					<div class="flex justify-center">
						<DotArray array={step.array} />
					</div>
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
