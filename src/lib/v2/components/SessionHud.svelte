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

	const label = $derived(
		limit.kind === 'time'
			? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`
			: `${itemsDone}/${limit.items}`
	);
</script>

<!-- Back link on the left, countdown and score on the right. Small screens: pinned
	 across the top of the viewport. Roomy screens: the width of the content column,
	 floating roughly midway between the top of the screen and the task. -->
<div
	class="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+0.75rem)] z-20 flex items-center justify-between gap-2 px-3 roomy:absolute roomy:top-auto roomy:right-auto roomy:bottom-full roomy:left-1/2 roomy:mb-[14svh] roomy:w-sm roomy:-translate-x-1/2 roomy:px-0"
	aria-hidden="true"
>
	<BackLink url={backUrl} />
	<div class="flex items-center gap-2" translate="no">
		<div
			class="rounded-full border-2 border-slate-200 bg-white px-4 py-1 font-bold whitespace-nowrap text-slate-600 tabular-nums shadow-xs"
		>
			{label}
		</div>
		{#if correct > 0}
			<div
				class="rounded-full border-2 border-emerald-200 bg-emerald-50 px-3 py-1 font-bold whitespace-nowrap text-emerald-600 tabular-nums shadow-xs"
			>
				✓ {correct}
			</div>
		{/if}
	</div>
</div>
