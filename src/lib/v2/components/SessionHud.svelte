<script lang="ts">
	import BackLink from '#lib/components/BackLink.svelte';
	import type { Limit } from '#lib/v2/settings.ts';

	let {
		backUrl,
		limit,
		remaining,
		itemsDone,
		correct
	}: {
		backUrl: string;
		limit: Limit;
		/** seconds left (time limits only) */
		remaining: number;
		itemsDone: number;
		correct: number;
	} = $props();

	const isTime = $derived(limit.kind === 'time');
	const label = $derived(
		limit.kind === 'time'
			? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
			: `${itemsDone}/${limit.items}`
	);
	const spokenCount = $derived(limit.kind === 'count' ? `${itemsDone} av ${limit.items}` : '');
</script>

<!-- Back link on the left, countdown and score on the right. Small screens: pinned
	 across the top of the viewport. Roomy screens: the width of the content column,
	 floating roughly midway between the top of the screen and the task. -->
<nav
	class="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-20 flex items-center justify-between gap-2 px-3 roomy:absolute roomy:top-auto roomy:right-auto roomy:bottom-full roomy:left-1/2 roomy:mb-[14svh] roomy:w-sm roomy:-translate-x-1/2 roomy:px-0"
	aria-label="Økt"
>
	<BackLink url={backUrl} />
	<div class="flex items-center gap-2" translate="no">
		<!-- role="timer" is implicitly not live, so the clock is read on request, not every second -->
		<div
			class="rounded-full border-2 border-slate-200 bg-white px-4 py-1 font-bold whitespace-nowrap text-slate-600 tabular-nums shadow-xs"
			role={isTime ? 'timer' : undefined}
		>
			{#if isTime}
				<span class="sr-only">Tid igjen: </span>{label}
			{:else}
				<span class="sr-only">Oppgaver: {spokenCount}</span><span aria-hidden="true">{label}</span>
			{/if}
		</div>
		{#if correct > 0}
			<div
				class="rounded-full border-2 border-emerald-200 bg-emerald-50 px-3 py-1 font-bold whitespace-nowrap text-emerald-700 tabular-nums shadow-xs"
			>
				<span class="sr-only">Riktige: </span><span aria-hidden="true">✓</span>
				{correct}
			</div>
		{/if}
	</div>
</nav>
